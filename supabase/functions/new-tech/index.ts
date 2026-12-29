// Edge Function: new-tech
// بتبعت إشعار لأجهزة صاحب التطبيق لما فني جديد يعمل حساب
// قاعدة البيانات بس اللي بتناديها (send_push)، ومعاها كلمة سر من push_config. علشان كده verify_jwt مقفول
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.97.0";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return say(405, { error: "POST only" });
  const { data: config, error } = await db.from("push_config").select("*").single();
  if (error) { console.error(error.message); return say(500, { error: "config" }); }
  if (req.headers.get("x-hook-secret") !== config.hook_secret) return say(401, { error: "no" });

  // المفاتيح بتتعمل هنا أول مرة، والمفتاح السري مابيخرجش من السيرفر
  if (!config.private_key) {
    const keys = webpush.generateVAPIDKeys();
    const { error: bad } = await db.from("push_config").update({ public_key: keys.publicKey, private_key: keys.privateKey }).eq("id", 1).is("private_key", null);
    return bad ? say(500, { error: bad.message }) : say(200, { keys: "made" });
  }

  const { user_id, endpoint } = await req.json();
  let note;
  if (endpoint) {
    note = { title: "الإشعارات اشتغلت", body: "أول ما فني يعمل حساب هيوصلك هنا", tag: "test" };
  } else {
    const { data: p } = await db.from("profiles").select("tech_name,shop_name,phone").eq("user_id", user_id).maybeSingle();
    if (!p) return say(404, { error: "no profile" });
    note = { title: "فني جديد اشترك", body: [p.tech_name || "من غير اسم", p.shop_name, p.phone].filter(Boolean).join("، "), tag: user_id };
  }

  let query = db.from("push_devices").select("endpoint,p256dh,auth");
  if (endpoint) query = query.eq("endpoint", endpoint);
  const { data: devices, error: broken } = await query;
  if (broken) return say(500, { error: broken.message });

  webpush.setVapidDetails("https://youseftark2005-web.github.io/Joe-tech/", config.public_key, config.private_key);
  const sent = await Promise.all((devices ?? []).map(async (d) => {
    try {
      const r = await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(note), { TTL: 86400, urgency: "high" });
      return r.statusCode;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode ?? 0;
      // الجهاز شال التطبيق أو قفل الإشعارات
      if (status === 404 || status === 410) await db.from("push_devices").delete().eq("endpoint", d.endpoint);
      else console.error("push", status, (e as Error).message);
      return status;
    }
  }));
  return say(200, { sent });
});
