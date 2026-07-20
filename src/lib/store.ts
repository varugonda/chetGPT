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
  const useBlob = useBlobStore();
  const onVercel = Boolean(process.env.VERCEL);

  // #region agent log
  fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H1',location:'store.ts:saveBrain',message:'saveBrain start',data:{useBlob,payloadLen:payload.length,onVercel},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  if (!useBlob && onVercel) {
    throw new Error(
      "Blob storage is not linked. In Vercel: Storage → open your Blob store → Connect Project → select this app (Production), then redeploy. You should see BLOB_STORE_ID and/or BLOB_READ_WRITE_TOKEN under Settings → Environment Variables.",
    );
  }

  if (useBlob) {
    try {
      await put(BLOB_PATHNAME, payload, {
        access: "private",
        contentType: "application/json",
        allowOverwrite: true,
        addRandomSuffix: false,
        multipart: payload.length > 4_000_000,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // #region agent log
      fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H2',location:'store.ts:blob-put',message:'blob put failed',data:{errorMessage:message.slice(0,400),payloadLen:payload.length},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      throw err;
    }
    return;
  }

  try {
    await ensureDataDir();
    await fs.writeFile(BRAIN_PATH, JSON.stringify(brain, null, 2), "utf8");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // #region agent log
    fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H1',location:'store.ts:fs-write',message:'fs write failed',data:{errorMessage:message.slice(0,400)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    throw err;
  }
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
