import { promises as fs } from "fs";
import path from "path";
import { del, get, put } from "@vercel/blob";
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
const BLOB_PATHNAME = "chet-brain.json";

function useBlobStore(): boolean {
  // Connected Blob stores may expose either the classic RW token or
  // OIDC-based auth (BLOB_STORE_ID + VERCEL_OIDC_TOKEN on Vercel).
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID,
  );
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function streamToString(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder().decode(merged);
}

export async function saveBrain(brain: ChetBrain): Promise<void> {
  const payload = JSON.stringify(brain);

  if (!useBlobStore() && process.env.VERCEL) {
    throw new Error(
      "Blob storage is not linked. In Vercel: Storage → open your Blob store → Connect Project → select this app (Production), then redeploy. You should see BLOB_STORE_ID and/or BLOB_READ_WRITE_TOKEN under Settings → Environment Variables.",
    );
  }

  if (useBlobStore()) {
    await put(BLOB_PATHNAME, payload, {
      access: "private",
      contentType: "application/json",
      allowOverwrite: true,
      addRandomSuffix: false,
      multipart: payload.length > 4_000_000,
    });
    return;
  }

  await ensureDataDir();
  await fs.writeFile(BRAIN_PATH, JSON.stringify(brain, null, 2), "utf8");
}

export async function loadBrain(): Promise<ChetBrain | null> {
  if (useBlobStore()) {
    try {
      const result = await get(BLOB_PATHNAME, {
        access: "private",
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      const raw = await streamToString(result.stream);
      return JSON.parse(raw) as ChetBrain;
    } catch {
      return null;
    }
  }

  try {
    const raw = await fs.readFile(BRAIN_PATH, "utf8");
    return JSON.parse(raw) as ChetBrain;
  } catch {
    return null;
  }
}

export async function clearBrain(): Promise<void> {
  if (useBlobStore()) {
    try {
      await del(BLOB_PATHNAME);
    } catch {
      // already gone
    }
    return;
  }

  try {
    await fs.unlink(BRAIN_PATH);
  } catch {
    // already gone
  }
}
