import OpenAI from "openai";
import { loadBrain } from "@/lib/store";
import { retrieveSimilarMessages } from "@/lib/retrieve";
import { buildSystemPrompt } from "@/lib/prompt";

export const runtime = "nodejs";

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

  const examples = retrieveSimilarMessages(
    lastUser.content,
    brain.chetMessages,
    14,
  );
  const system = buildSystemPrompt(brain.friendName, examples);

  const openai = new OpenAI({ apiKey });
  const history = messages.slice(-16).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const stream = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.95,
    presence_penalty: 0.4,
    frequency_penalty: 0.3,
    messages: [{ role: "system", content: system }, ...history],
    stream: true,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content ?? "";
          if (text) controller.enqueue(encoder.encode(text));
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
