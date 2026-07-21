import OpenAI from "openai";
import { loadBrain } from "@/lib/store";
import { retrieveSimilarMessages } from "@/lib/retrieve";
import { buildSystemPrompt } from "@/lib/prompt";
import { buildVoiceProfile } from "@/lib/style";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: "Missing OPENAI_API_KEY. Add it to .env.local and restart.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  const brain = await loadBrain();
  if (!brain || brain.chetMessages.length === 0) {
    return new Response(
      JSON.stringify({
        error: "No Chet brain yet. Upload a WhatsApp export first.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const messages = body.messages ?? [];
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser?.content?.trim()) {
    return new Response(JSON.stringify({ error: "Send a message first." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const profile = buildVoiceProfile(brain.chetMessages);
  const examples = retrieveSimilarMessages(
    lastUser.content,
    brain.chetMessages,
    18,
  );
  const system = buildSystemPrompt(brain.friendName, examples, profile);

  const openai = new OpenAI({ apiKey });
  // Keep history short so few-shot voice examples dominate over prior assistant drift
  const history = messages.slice(-10).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  // Cap length so replies can't balloon into ChatGPT essays
  const maxOutputTokens = Math.max(
    40,
    Math.min(160, Math.round(profile.medianWords * 12 + 40)),
  );

  let stream;
  try {
    stream = await openai.responses.create({
      model,
      temperature: 1.05,
      top_p: 0.9,
      max_output_tokens: maxOutputTokens,
      instructions: system,
      input: history,
      stream: true,
    });
  } catch (err) {
    const status =
      err && typeof err === "object" && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({
        error: message || "OpenAI request failed.",
      }),
      {
        status: status && status >= 400 && status < 600 ? status : 502,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "response.output_text.delta" && event.delta) {
            controller.enqueue(encoder.encode(event.delta));
          }
        }
      } catch (err) {
        console.error(err);
        controller.enqueue(
          encoder.encode("\n\n(chetGPT short-circuited — check the server logs)"),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
