// Edge Function: store-order
// بتبعت طلب الفني لصاحب المتجر من السيرفر. طرق الإرسال، وأول واحدة متظبطة في الـ Secrets هي اللي بتشتغل:
//   1) Telegram: TELEGRAM_TOKEN من BotFather، و TELEGRAM_PAIR_CODE كلمة صاحب المتجر يبعتها للبوت مرة واحدة علشان يعرفه
//   2) واتساب الرسمي من Meta: WA_TOKEN و WA_PHONE_ID و OWNER_WHATSAPP، وقالب معتمد اسمه new_order لغته ar وفيه 7 متغيرات
//   3) CallMeBot (للاستخدام الشخصي بس حسب شروطهم): CALLMEBOT_KEY و OWNER_WHATSAPP

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const env = (name: string) => Deno.env.get(name) ?? "";

// بيرجع رقم محادثة صاحب المتجر: المحفوظ، أو اللي بعت كلمة الربط للبوت في آخر 24 ساعة
async function telegramChat(): Promise<number | null> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const url = `${env("SUPABASE_URL")}/rest/v1/store_notify`;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const saved = await fetch(`${url}?id=eq.1&select=telegram_chat`, { headers });
  const rows = saved.ok ? await saved.json() : [];
  if (rows[0]) return rows[0].telegram_chat;
  const code = env("TELEGRAM_PAIR_CODE");
  if (!code) return null;
  const updates = await (await fetch(`https://api.telegram.org/bot${env("TELEGRAM_TOKEN")}/getUpdates`)).json();
  const hit = (updates.result ?? []).find((u: any) => u.message?.chat?.type === "private" && u.message.text?.trim().toLowerCase() === code.toLowerCase());
  if (!hit) return null;
  const chat = hit.message.chat.id;
  await fetch(url, { method: "POST", headers, body: JSON.stringify({ id: 1, telegram_chat: chat }) });
  return chat;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "POST only" });

  let id = 0;
  try { id = Number((await req.json()).id); } catch { /* طلب مش مظبوط */ }
  if (!Number.isSafeInteger(id) || id < 1) return reply(400, { error: "bad id" });

  const telegram = Boolean(env("TELEGRAM_TOKEN"));
  const official = Boolean(env("WA_TOKEN") && env("WA_PHONE_ID") && env("OWNER_WHATSAPP"));
  const callmebot = Boolean(env("CALLMEBOT_KEY") && env("OWNER_WHATSAPP"));
  if (!telegram && !official && !callmebot) return reply(503, { error: "no sending method set" });
  const chat = telegram ? await telegramChat() : null;
  if (telegram && !chat) return reply(503, { error: "telegram not paired" });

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

  const text = [o.urgent ? "🔴 طلب مستعجل من JOE Tech" : "طلب جديد من JOE Tech", `القطعة: ${item}`, `العدد: ${o.qty}`,
    `الفني: ${clean(o.tech_name)}`, `المحل: ${clean(o.shop_name)}`, `التليفون: ${clean(o.phone)}`, `الوقت: ${when}`, "رد بالسعر من المتجر في التطبيق."].join("\n");

  let res: Response;
  if (telegram) {
    res = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_TOKEN")}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chat, text }),
    });
  } else if (official) {
    const values = [urgency, item, String(o.qty), clean(o.tech_name), clean(o.shop_name), clean(o.phone), when];
    res = await fetch(`https://graph.facebook.com/v23.0/${env("WA_PHONE_ID")}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env("WA_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to: env("OWNER_WHATSAPP"), type: "template",
        template: { name: "new_order", language: { code: "ar" }, components: [{ type: "body", parameters: values.map((text) => ({ type: "text", text })) }] },
      }),
    });
  } else {
    res = await fetch(`https://api.callmebot.com/whatsapp.php?${new URLSearchParams({ phone: env("OWNER_WHATSAPP"), text, apikey: env("CALLMEBOT_KEY") })}`);
  }
  if (!res.ok) {
    console.error("send", res.status, (await res.text()).slice(0, 500));
    return reply(502, { error: "send failed" });
  }
  return reply(200, { sent: true });
});
