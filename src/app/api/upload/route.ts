import { NextResponse } from "next/server";
import {
  filterBySenders,
  listSenders,
  parseFriendNames,
  parseWhatsAppExport,
} from "@/lib/whatsapp";
import { saveBrain } from "@/lib/store";
import { requireAdmin } from "@/lib/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

function collectFiles(form: FormData): File[] {
  const fromFiles = form.getAll("files").filter((f): f is File => f instanceof File);
  if (fromFiles.length > 0) return fromFiles;

  const single = form.get("file");
  return single instanceof File ? [single] : [];
}

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;

  try {
    const form = await request.formData();
    const friendNames = parseFriendNames(String(form.get("friendName") ?? ""));
    const files = collectFiles(form);

    if (friendNames.length === 0) {
      return NextResponse.json(
        {
          error:
            "Tell us Chet's name(s) exactly as they appear in the export(s). Comma-separate if they differ across chats.",
        },
        { status: 400 },
      );
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Upload one or more WhatsApp .txt exports." },
        { status: 400 },
      );
    }

    const allMessages = [];
    const sources: string[] = [];

    for (const file of files) {
      const raw = await file.text();
      const parsed = parseWhatsAppExport(raw);
      if (parsed.length === 0) {
        return NextResponse.json(
          {
            error: `Couldn't parse messages in "${file.name}". Export as .txt (Without Media is fine).`,
          },
          { status: 400 },
        );
      }
      allMessages.push(...parsed);
      sources.push(file.name);
    }

    const senders = listSenders(allMessages);
    const chetMessages = filterBySenders(allMessages, friendNames);

    if (chetMessages.length === 0) {
      return NextResponse.json(
        {
          error: `No messages from "${friendNames.join(", ")}". Pick a sender from the list (comma-separate aliases if needed).`,
          senders,
        },
        { status: 400 },
      );
    }

    const brain = {
      friendName: friendNames[0],
      friendNames,
      sources,
      uploadedAt: new Date().toISOString(),
      totalMessages: allMessages.length,
      chetMessages,
      senders,
    };

    await saveBrain(brain);

    return NextResponse.json({
      ok: true,
      friendName: friendNames[0],
      friendNames,
      sources,
      fileCount: files.length,
      chetCount: chetMessages.length,
      totalMessages: allMessages.length,
      senders,
    });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "";
    return NextResponse.json(
      {
        error: message.startsWith("Blob storage")
          ? message
          : "Upload failed. Try again with WhatsApp .txt export(s).",
      },
      { status: 500 },
    );
  }
}
