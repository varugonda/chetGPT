import { NextResponse } from "next/server";
import { loadBrain, clearBrain } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  const brain = await loadBrain();
  if (!brain) {
    return NextResponse.json({ ready: false });
  }

  return NextResponse.json({
    ready: true,
    friendName: brain.friendName,
    chetCount: brain.chetMessages.length,
    totalMessages: brain.totalMessages,
    uploadedAt: brain.uploadedAt,
    senders: brain.senders,
  });
}

export async function DELETE() {
  await clearBrain();
  return NextResponse.json({ ok: true });
}
