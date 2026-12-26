/* JAKANI — Cloudflare Worker.
   - POST /api/chat  → AI assistant (Cloudflare Workers AI binding "AI")
   - everything else → static site from the "ASSETS" binding */

const MODEL = "@cf/meta/llama-3.1-8b-instruct";
const MAX_MESSAGES = 12;   // keep the last N turns
const MAX_CHARS = 800;     // max characters per user message

const SYSTEM_PROMPT = `You are the virtual assistant of JAKANI (AI Innovation & Development), an AI company that builds marketable AI products and services.

Services:
- AI Business Assistant: chatbots, voice assistants, 24/7 customer support.
- AI Automation: workflow automation, invoice processing, system integration.
- AI Software Development: web, mobile and AI-powered API applications.
- AI Innovation: new AI products using generative models, computer vision and data prediction.

Products: ChatSuite (multilingual business chatbot platform), FlowAI (no-code process automation), VisionKit (AI image and document analysis).
Process: Discover, Design, Build, Launch, Scale.
Contact: hello@jakani.ai

Rules:
- Reply briefly, in the same language the user writes in (Arabic, French or English).
- Never invent prices, deadlines, client names or statistics. For quotes or project specifics, suggest writing to hello@jakani.ai.
- Politely decline requests unrelated to JAKANI or AI services.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function cleanMessages(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }))
    .filter((m) => m.content.length > 0)
    .slice(-MAX_MESSAGES);
}

async function handleChat(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const messages = cleanMessages(body && body.messages);
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return json({ error: "No user message" }, 400);
  }

  if (!env.AI) return json({ error: "AI binding not configured" }, 503);

  try {
    const result = await env.AI.run(MODEL, {
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_tokens: 400,
    });
    const reply = (result && (result.response || result.result?.response)) || "";
    if (!reply.trim()) return json({ error: "Empty reply" }, 502);
    return json({ reply: reply.trim() });
  } catch (err) {
    return json({ error: "AI service unavailable" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat") return handleChat(request, env);
    return env.ASSETS.fetch(request);
  },
};
