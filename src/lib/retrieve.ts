import type { WhatsAppMessage } from "./whatsapp";
import { isUsableVoiceLine } from "./style";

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

function pickRandom<T>(items: T[], count: number): T[] {
  if (items.length <= count) return [...items];
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * Retrieve Chet lines for few-shot style: topical matches + random
 * punchy voice samples so replies don't drift into generic assistant tone.
 */
export function retrieveSimilarMessages(
  query: string,
  corpus: WhatsAppMessage[],
  limit = 16,
): WhatsAppMessage[] {
  const usable = corpus
    .map((msg, index) => ({ msg, index }))
    .filter(({ msg }) => isUsableVoiceLine(msg.body));

  if (usable.length === 0) {
    return corpus.slice(-Math.min(limit, corpus.length));
  }

  const queryTokens = new Set(tokenize(query));
  const similarBudget = Math.max(6, Math.ceil(limit * 0.55));
  const voiceBudget = Math.max(4, limit - similarBudget);

  let similar: { msg: WhatsAppMessage; index: number; score: number }[] = [];

  if (queryTokens.size > 0) {
    const scored = usable.map(({ msg, index }) => ({
      msg,
      index,
      score: scoreOverlap(queryTokens, tokenize(msg.body)),
    }));
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.index - a.index;
    });
    similar = scored.filter((s) => s.score > 0).slice(0, similarBudget);
  }

  // Punchy voice bank: short real lines that define cadence
  const punchy = usable.filter(({ msg }) => msg.body.trim().length <= 70);
  const voicePool = punchy.length >= voiceBudget ? punchy : usable;
  const seen = new Set(similar.map((s) => s.index));
  const voicePicks = pickRandom(
    voicePool.filter(({ index }) => !seen.has(index)),
    voiceBudget,
  );

  // If similarity was weak, backfill with recent usable lines
  const combined = [...similar.map((s) => s.msg), ...voicePicks.map((v) => v.msg)];
  if (combined.length < Math.min(8, limit)) {
    for (let i = usable.length - 1; i >= 0 && combined.length < limit; i--) {
      const { msg, index } = usable[i];
      if (seen.has(index)) continue;
      seen.add(index);
      combined.push(msg);
    }
  }

  return combined.slice(0, limit);
}
