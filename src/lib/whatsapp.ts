export type WhatsAppMessage = {
  timestamp: string;
  sender: string;
  body: string;
};

/** Common WhatsApp export line formats (iOS + Android, various locales). */
const LINE_PATTERNS = [
  // [10/21/23, 3:45:12 PM] Name: Message
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\]\s*([^:]+):\s([\s\S]*)$/i,
  // 10/21/23, 3:45:12 PM - Name: Message
  /^(\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\s+-\s+([^:]+):\s([\s\S]*)$/i,
  // [21/10/2023, 15:45:12] Name: Message
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s([\s\S]*)$/,
  // 21.10.2023, 15:45 - Name: Message
  /^(\d{1,2}\.\d{1,2}\.\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?)\s+-\s+([^:]+):\s([\s\S]*)$/,
];

const SYSTEM_MARKERS = [
  "Messages and calls are end-to-end encrypted",
  "You created this group",
  "You added",
  "changed the subject",
  "changed this group's icon",
  "left",
  "joined using this group's invite link",
  "<Media omitted>",
  "image omitted",
  "video omitted",
  "audio omitted",
  "sticker omitted",
  "GIF omitted",
  "document omitted",
  "Contact card omitted",
  "This message was deleted",
  "You deleted this message",
];

function isSystemOrMedia(body: string): boolean {
  const trimmed = body.trim();
  if (!trimmed) return true;
  return SYSTEM_MARKERS.some((m) => trimmed.includes(m) || trimmed === m);
}

function parseLine(line: string): WhatsAppMessage | null {
  for (const pattern of LINE_PATTERNS) {
    const match = line.match(pattern);
    if (!match) continue;
    const [, timestamp, sender, body] = match;
    return {
      timestamp: timestamp.trim(),
      sender: sender.trim(),
      body: body.trim(),
    };
  }
  return null;
}

export function parseWhatsAppExport(raw: string): WhatsAppMessage[] {
  const normalized = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const messages: WhatsAppMessage[] = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    const parsed = parseLine(line);
    if (parsed) {
      if (!isSystemOrMedia(parsed.body)) {
        messages.push(parsed);
      }
      continue;
    }
    // Continuation of previous multi-line message
    if (messages.length > 0) {
      messages[messages.length - 1].body += "\n" + line;
    }
  }

  return messages;
}

export function listSenders(messages: WhatsAppMessage[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of messages) {
    counts.set(m.sender, (counts.get(m.sender) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function filterBySender(
  messages: WhatsAppMessage[],
  senderName: string,
): WhatsAppMessage[] {
  return filterBySenders(messages, [senderName]);
}

/** Match one or more display names (e.g. "Chet" in one chat, "Chet W." in another). */
export function filterBySenders(
  messages: WhatsAppMessage[],
  senderNames: string[],
): WhatsAppMessage[] {
  const needles = new Set(
    senderNames.map((n) => n.trim().toLowerCase()).filter(Boolean),
  );
  if (needles.size === 0) return [];
  return messages.filter((m) => needles.has(m.sender.toLowerCase()));
}

export function parseFriendNames(raw: string): string[] {
  return raw
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
}
