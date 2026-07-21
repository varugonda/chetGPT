import type { WhatsAppMessage } from "./whatsapp";

export type VoiceProfile = {
  sampleCount: number;
  medianWords: number;
  medianChars: number;
  shortPct: number;
  allLowerPct: number;
  noEndPunctPct: number;
  emojiPct: number;
};

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Drop junk / concatenated export artifacts before profiling or few-shotting. */
export function isUsableVoiceLine(body: string): boolean {
  const t = body.trim();
  if (t.length < 2 || t.length > 220) return false;
  if (/omitted|This message was edited|‎|image omitted|video omitted/i.test(t)) {
    return false;
  }
  // Likely multi-message paste from a bad export parse
  if ((t.match(/\n/g) ?? []).length >= 2) return false;
  return true;
}

export function buildVoiceProfile(messages: WhatsAppMessage[]): VoiceProfile {
  const usable = messages.map((m) => m.body).filter(isUsableVoiceLine);
  const words = usable.map((b) => b.split(/\s+/).filter(Boolean).length);
  const chars = usable.map((b) => b.length);
  const short = usable.filter((b) => b.length < 40).length;
  const allLower = usable.filter(
    (b) => b === b.toLowerCase() && /[a-z]/.test(b),
  ).length;
  const noEndPunct = usable.filter((b) => !/[.!?]$/.test(b.trim())).length;
  const emoji = usable.filter((b) =>
    /\p{Extended_Pictographic}/u.test(b),
  ).length;
  const n = Math.max(usable.length, 1);

  return {
    sampleCount: usable.length,
    medianWords: median(words),
    medianChars: median(chars),
    shortPct: Math.round((100 * short) / n),
    allLowerPct: Math.round((100 * allLower) / n),
    noEndPunctPct: Math.round((100 * noEndPunct) / n),
    emojiPct: Math.round((100 * emoji) / n),
  };
}
