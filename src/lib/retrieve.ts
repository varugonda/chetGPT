import type { WhatsAppMessage } from "./whatsapp";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreOverlap(queryTokens: Set<string>, docTokens: string[]): number {
  if (docTokens.length === 0) return 0;
  let hits = 0;
  for (const t of docTokens) {
    if (queryTokens.has(t)) hits += 1;
  }
  // Prefer shorter, punchier Chet lines that still match
  return hits / Math.sqrt(docTokens.length);
}

/**
 * Retrieve Chet lines that best match the user's message.
 * Cheap lexical overlap — good enough for style few-shotting.
 */
export function retrieveSimilarMessages(
  query: string,
  corpus: WhatsAppMessage[],
  limit = 12,
): WhatsAppMessage[] {
  const queryTokens = new Set(tokenize(query));
  if (queryTokens.size === 0) {
    return corpus.slice(-limit);
  }

  const scored = corpus.map((msg, index) => ({
    msg,
    index,
    score: scoreOverlap(queryTokens, tokenize(msg.body)),
  }));

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.index - a.index; // prefer more recent on ties
  });

  const top = scored.filter((s) => s.score > 0).slice(0, limit);
  if (top.length >= Math.min(4, limit)) {
    return top.map((s) => s.msg);
  }

  // Fallback: mix recent messages so the model still has voice samples
  const recent = corpus.slice(-Math.max(limit - top.length, 6));
  const seen = new Set(top.map((s) => s.index));
  for (let i = recent.length - 1; i >= 0 && top.length < limit; i--) {
    const msg = recent[i];
    const idx = corpus.length - recent.length + i;
    if (seen.has(idx)) continue;
    top.push({ msg, index: idx, score: 0 });
    seen.add(idx);
  }

  return top.map((s) => s.msg);
}
