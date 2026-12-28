// Edge Function: store-order
// بتبعت طلب الفني لواتساب صاحب المتجر من السيرفر، والفني مابيفتحش واتساب
// الأسرار (Secrets) المطلوبة:
//   OWNER_WHATSAPP = رقمك بالكود الدولي من غير + (مثلاً 201xxxxxxxxx)
// وبعدها طريقة واحدة من الاتنين:
//   1) الرسمية من Meta: WA_TOKEN و WA_PHONE_ID، ومعاهم قالب معتمد اسمه new_order لغته ar وفيه 7 متغيرات
//   2) CallMeBot (للاستخدام الشخصي بس حسب شروطهم): CALLMEBOT_KEY

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const env = (name: string) => Deno.env.get(name) ?? "";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "POST only" });

  let id = 0;
  try { id = Number((await req.json()).id); } catch { /* طلب مش مظبوط */ }
  if (!Number.isSafeInteger(id) || id < 1) return reply(400, { error: "bad id" });
  if (!env("OWNER_WHATSAPP")) return reply(500, { error: "OWNER_WHATSAPP is missing" });

  // بنجيب الطلب من قاعدة البيانات نفسها، مش من كلام المتصفح
  const claim = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/claim_order`, {
    method: "POST",
    headers: { Authorization: req.headers.get("Authorization") ?? "", apikey: req.headers.get("apikey") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: id }),
  });
  if (!claim.ok) return reply(claim.status === 401 ? 401 : 500, { error: "claim failed" });
  const o = await claim.json();
  if (!o) return reply(200, { sent: false });

  const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim() || "-";
  const when = new Date(o.created_at).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
  const item = `${clean(o.part)} ${clean(o.model)}`;
  const urgency = o.urgent ? "مستعجل" : "عادي";

  let res: Response;
  if (env("WA_TOKEN") && env("WA_PHONE_ID")) {
    const values = [urgency, item, String(o.qty), clean(o.tech_name), clean(o.shop_name), clean(o.phone), when];
    res = await fetch(`https://graph.facebook.com/v23.0/${env("WA_PHONE_ID")}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env("WA_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to: env("OWNER_WHATSAPP"), type: "template",
        template: { name: "new_order", language: { code: "ar" }, components: [{ type: "body", parameters: values.map((text) => ({ type: "text", text })) }] },
      }),
    });
  } else if (env("CALLMEBOT_KEY")) {
    const text = [o.urgent ? "🔴 طلب مستعجل من JOE Tech" : "طلب جديد من JOE Tech", `القطعة: ${item}`, `العدد: ${o.qty}`,
      `الفني: ${clean(o.tech_name)}`, `المحل: ${clean(o.shop_name)}`, `التليفون: ${clean(o.phone)}`, `الوقت: ${when}`, "رد بالسعر من المتجر في التطبيق."].join("\n");
    res = await fetch(`https://api.callmebot.com/whatsapp.php?${new URLSearchParams({ phone: env("OWNER_WHATSAPP"), text, apikey: env("CALLMEBOT_KEY") })}`);
  } else {
    return reply(500, { error: "no WhatsApp method set" });
  }
  if (!res.ok) {
    console.error("whatsapp", res.status, (await res.text()).slice(0, 500));
    return reply(502, { error: "whatsapp failed" });
  }
  return reply(200, { sent: true });
});
