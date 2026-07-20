import { NextResponse } from "next/server";
import {
  filterBySender,
  listSenders,
  parseWhatsAppExport,
} from "@/lib/whatsapp";
import { saveBrain } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const friendName = String(form.get("friendName") ?? "").trim();

    if (!friendName) {
      return NextResponse.json(
        { error: "Tell us Chet's name exactly as it appears in the export." },
        { status: 400 },
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Upload a WhatsApp .txt export." },
        { status: 400 },
      );
    }

    const raw = await file.text();
    const allMessages = parseWhatsAppExport(raw);

    if (allMessages.length === 0) {
      return NextResponse.json(
        {
          error:
            "Couldn't parse any messages. Export the chat as a .txt file (Without Media is fine).",
        },
        { status: 400 },
      );
    }

    const senders = listSenders(allMessages);
    const chetMessages = filterBySender(allMessages, friendName);

    if (chetMessages.length === 0) {
      return NextResponse.json(
        {
          error: `No messages from "${friendName}". Pick a sender from the list.`,
          senders,
        },
        { status: 400 },
      );
    }

    const brain = {
      friendName,
      uploadedAt: new Date().toISOString(),
      totalMessages: allMessages.length,
      chetMessages,
      senders,
    };

    await saveBrain(brain);

    return NextResponse.json({
      ok: true,
      friendName,
      chetCount: chetMessages.length,
      totalMessages: allMessages.length,
      senders,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Upload failed. Try again with a .txt WhatsApp export." },
      { status: 500 },
    );
  }
}
