// Edge Function: panic-ai
// بتستقبل صور الـ panic من الموقع وتبعتها لـ Claude، والمفتاح السري بيفضل هنا على السيرفر
// قبل التشغيل: ضيف Secret اسمه ANTHROPIC_API_KEY، وشغّل JOE_Tech_ai.sql

const MODEL = "claude-sonnet-5-6";
const MAX_IMAGES = 4;
const MAX_BODY = 12_000_000; // حوالي 12 ميجا

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const fail = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail(405, "POST only");

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return fail(500, "ANTHROPIC_API_KEY is missing");

  // 1) لازم يكون مسجّل دخول، ولسه ماخلّصش حد اليوم
  const headers = {
    Authorization: req.headers.get("Authorization") ?? "",
    apikey: req.headers.get("apikey") ?? "",
    "Content-Type": "application/json",
  };
  const quota = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/use_ai`, { method: "POST", headers, body: "{}" });
  if (quota.status === 401 || quota.status === 403) return fail(401, "sign in first");
  if (!quota.ok) return fail(500, "run JOE_Tech_ai.sql first");
  if ((await quota.json()) !== true) return fail(429, "daily limit");

  // 2) نتأكد من شكل الطلب
  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(413, "too large");
  let body;
  try { body = JSON.parse(raw); } catch { return fail(400, "bad json"); }
  const turns = Array.isArray(body.turns) ? body.turns : [];
  const images = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
  const valid = turns.length > 0 && turns.length <= 20 && turns.at(-1).role === "user" &&
    turns.every((t: any) => (t.role === "user" || t.role === "assistant") && typeof t.content === "string" && t.content.length <= 20000);
  if (!valid || !images.every((i: unknown) => typeof i === "string")) return fail(400, "bad request");

  const messages = turns.map((t: any) => ({ role: t.role, content: t.content }));
  if (images.length) {
    const last = messages[messages.length - 1];
    last.content = [
      ...images.map((data: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })),
      { type: "text", text: last.content },
    ];
  }

  // 3) نكلّم Claude ونرجّع الكلام أول بأول
  const ai = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4000,
      stream: true,
      system: "You only help with iPhone panic logs and iPhone repair. Politely decline anything else.",
      messages,
    }),
  });
  if (!ai.ok || !ai.body) {
    console.error(ai.status, await ai.text());
    return fail(ai.status === 429 ? 429 : 502, "ai error");
  }

  let rest = "";
  const text = ai.body.pipeThrough(new TextDecoderStream()).pipeThrough(new TransformStream<string, string>({
    transform(chunk, out) {
      const lines = (rest + chunk).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const event = JSON.parse(line.slice(5));
        if (event.type === "content_block_delta" && event.delta?.type === "text_delta") out.enqueue(event.delta.text);
      }
    },
  })).pipeThrough(new TextEncoderStream());
  return new Response(text, { headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } });
});
