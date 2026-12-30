// Edge Function: customer-ready
// بتبعت للعميل رسالة واتساب إن جهازه جاهز، من غير ما الفني يعمل حاجة
// قاعدة البيانات بس اللي بتناديها (tell_customer_ready)، ومعاها كلمة سر من push_config. علشان كده verify_jwt مقفول
// محتاجة WHATSAPP_TOKEN وWHATSAPP_PHONE_ID في أسرار Supabase. من غيرهم مابتبعتش حاجة
import { createClient } from "npm:@supabase/supabase-js@2.97.0";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const READY = "جاهز للاستلام";
const WAIT = 45000; // وقت «تراجع» لو الفني داس بالغلط
const PER_DAY = 60; // أقصى رسايل للفني الواحد في اليوم

// أرقام مصر 01xxxxxxxxx بتبقى 201xxxxxxxxx
function phoneOf(text: string) {
  const latin = text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const n = latin.replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=1\d{9}$)/, "20");
  return n.length >= 11 && n.length <= 15 ? n : "";
}
// واتساب بيرفض السطور والمسافات الكتير جوه الخانات
const clean = (text: string, max: number) => text.replace(/\s+/g, " ").trim().slice(0, max);

async function send(id: number) {
  await new Promise((done) => setTimeout(done, WAIT));
  // بنحجز الرسالة الأول، علشان ماتتبعتش مرتين. ولو الفني رجع في كلامه مابتتبعتش
  const { data: x, error } = await db.from("repairs").update({ ready_sent_at: new Date().toISOString(), ready_error: null })
    .eq("id", id).eq("status", READY).is("delivered_at", null).is("ready_sent_at", null)
    .select("user_id,customer_name,customer_phone,model,track_code").maybeSingle();
  if (error) return console.error("claim", error.message);
  if (!x) return;
  const fail = async (why: string) => { console.error("customer-ready", id, why); await db.from("repairs").update({ ready_sent_at: null, ready_error: why.slice(0, 300) }).eq("id", id); };
  try {
    const to = phoneOf(x.customer_phone ?? "");
    if (!to) return await fail("رقم العميل مش صحيح");
    const { count } = await db.from("repairs").select("id", { count: "exact", head: true }).eq("user_id", x.user_id).gte("ready_sent_at", new Date(Date.now() - 864e5).toISOString());
    if ((count ?? 0) > PER_DAY) return await fail("عدد رسايل اليوم خلص");
    const { data: p } = await db.from("profiles").select("shop_name,phone,address").eq("user_id", x.user_id).maybeSingle();
    const values = [x.customer_name || "بحضرتك", x.model || "بتاعك", [p?.shop_name || "المحل", p?.address].filter(Boolean).join("، "), p?.phone || "رقم المحل"].map((v) => ({ type: "text", text: clean(v, 200) }));
    const r = await fetch(`https://graph.facebook.com/v23.0/${Deno.env.get("WHATSAPP_PHONE_ID")}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${Deno.env.get("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to, type: "template",
        template: { name: "device_ready", language: { code: "ar" }, components: [
          { type: "body", parameters: values },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: x.track_code }] },
        ] },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      const body = await r.json().catch(() => null);
      await fail(`واتساب ${r.status}: ${body?.error?.message ?? ""}`);
    }
  } catch (e) {
    await fail((e as Error).message);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return say(405, { error: "POST only" });
  const { data: config, error } = await db.from("push_config").select("hook_secret").single();
  if (error) return say(500, { error: "config" });
  if (req.headers.get("x-hook-secret") !== config.hook_secret) return say(401, { error: "no" });
  if (!Deno.env.get("WHATSAPP_TOKEN") || !Deno.env.get("WHATSAPP_PHONE_ID")) return say(200, { sent: false, why: "not set up" });
  const { id } = await req.json().catch(() => ({}));
  if (!Number.isInteger(id)) return say(400, { error: "id" });
  EdgeRuntime.waitUntil(send(id));
  return say(202, { queued: true });
});

