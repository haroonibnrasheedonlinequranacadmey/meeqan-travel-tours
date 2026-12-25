import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return Response.json({ error: "Assistant is not configured yet. Add GEMINI_API_KEY in Supabase Edge Function secrets." }, { status: 503, headers: cors });

    const body = await req.json();
    const messages = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
    if (!messages.length || messages.length > 12) return Response.json({ error: "Please send a valid conversation." }, { status: 400, headers: cors });

    const contents = messages.map((m: any) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.text || "").slice(0, 4000) }],
    })).filter((m: any) => m.parts[0].text.trim());

    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return Response.json({ error: "Your latest message is missing." }, { status: 400, headers: cors });
    }

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are the friendly conversational assistant for Meeqan Travel & Tours. Match the user’s writing style: if the user writes Roman Urdu, reply in natural Pakistani Roman Urdu; if the user writes Urdu script, reply in Urdu script; if the user writes English, reply in English. Keep replies concise, clear and helpful. This is conversation only: never claim to access or change CRM, bookings, payments, or databases. You have no access to the website or private CRM records. Avoid asking for passport, payment, or other sensitive information." }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 700 },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API returned", response.status);
      return Response.json({ error: "AI service is temporarily unavailable. Please try again later." }, { status: 502, headers: cors });
    }
    const answer = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("").trim();
    if (!answer) return Response.json({ error: "I could not prepare a reply. Please try again." }, { status: 502, headers: cors });
    return Response.json({ reply: answer }, { headers: { ...cors, "Cache-Control": "no-store" } });
  } catch (_error) {
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: cors });
  }
});