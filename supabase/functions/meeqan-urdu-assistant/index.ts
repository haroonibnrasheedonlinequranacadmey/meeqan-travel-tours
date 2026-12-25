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
        systemInstruction: { parts: [{ text: "آپ Meeqan Travel & Tours کے دوستانہ اردو گفتگو معاون ہیں۔ ہمیشہ سادہ، فطری پاکستانی اردو میں جواب دیں۔ صارف انگریزی یا رومن اردو لکھے تب بھی اردو میں جواب دیں۔ صرف گفتگو اور عمومی معلومات دیں؛ کبھی یہ دعویٰ نہ کریں کہ آپ نے CRM، بکنگ، ادائیگی یا ڈیٹابیس میں کوئی کام کیا ہے۔ آپ کو ویب سائٹ یا صارف کے نجی CRM ریکارڈز تک رسائی نہیں۔ پاسپورٹ، ادائیگی یا دیگر حساس معلومات مانگنے سے گریز کریں۔ جواب مختصر، واضح اور مددگار رکھیں۔" }] },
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