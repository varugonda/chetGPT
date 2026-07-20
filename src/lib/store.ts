import { promises as fs } from "fs";
import path from "path";
import type { WhatsAppMessage } from "./whatsapp";

export type ChetBrain = {
  friendName: string;
  /** All aliases used when filtering (supports multi-chat name variants). */
  friendNames?: string[];
  /** Source export filenames. */
  sources?: string[];
  uploadedAt: string;
  totalMessages: number;
  chetMessages: WhatsAppMessage[];
  senders: { name: string; count: number }[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const BRAIN_PATH = path.join(DATA_DIR, "chet-brain.json");

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function saveBrain(brain: ChetBrain): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(BRAIN_PATH, JSON.stringify(brain, null, 2), "utf8");
}

export async function loadBrain(): Promise<ChetBrain | null> {
  try {
    const raw = await fs.readFile(BRAIN_PATH, "utf8");
    return JSON.parse(raw) as ChetBrain;
  } catch {
    return null;
  }
}

export async function clearBrain(): Promise<void> {
  try {
    await fs.unlink(BRAIN_PATH);
  } catch {
    // already gone
  }
}
