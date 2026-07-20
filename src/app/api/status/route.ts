import { NextResponse } from "next/server";
import { loadBrain, clearBrain } from "@/lib/store";
import { requireAdmin } from "@/lib/admin";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET() {
  const brain = await loadBrain();
  if (!brain) {
    return NextResponse.json({
      ready: false,
      adminRequired: Boolean(process.env.ADMIN_SECRET?.trim()),
      storage: process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
        ? "blob"
        : "filesystem",
      onVercel: Boolean(process.env.VERCEL),
      blobAuth: process.env.BLOB_READ_WRITE_TOKEN
        ? "token"
        : process.env.BLOB_STORE_ID
          ? "oidc"
          : "none",
    });
  }

  return NextResponse.json({
    ready: true,
    friendName: brain.friendName,
    chetCount: brain.chetMessages.length,
    totalMessages: brain.totalMessages,
    uploadedAt: brain.uploadedAt,
    senders: brain.senders,
    adminRequired: Boolean(process.env.ADMIN_SECRET?.trim()),
    storage: process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
      ? "blob"
      : "filesystem",
    onVercel: Boolean(process.env.VERCEL),
    blobAuth: process.env.BLOB_READ_WRITE_TOKEN
      ? "token"
      : process.env.BLOB_STORE_ID
        ? "oidc"
        : "none",
  });
}

export async function DELETE(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  await clearBrain();
  return NextResponse.json({ ok: true });
}
