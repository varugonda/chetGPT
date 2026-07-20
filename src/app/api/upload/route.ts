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

    // #region agent log
    fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H3',location:'api/upload/route.ts:form',message:'formData parsed',data:{friendNameCount:friendNames.length,fileCount:files.length,fileNames:files.map(f=>f.name).slice(0,5),fileSizes:files.map(f=>f.size).slice(0,5),useBlob:Boolean(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID),onVercel:Boolean(process.env.VERCEL),blobAuth:process.env.BLOB_READ_WRITE_TOKEN?'token':process.env.BLOB_STORE_ID?'oidc':'none'},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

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

    // #region agent log
    fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H1',location:'api/upload/route.ts:success',message:'upload succeeded',data:{fileCount:files.length,chetCount:chetMessages.length,payloadApprox:JSON.stringify(brain).length,useBlob:Boolean(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID),onVercel:Boolean(process.env.VERCEL),blobAuth:process.env.BLOB_READ_WRITE_TOKEN?'token':process.env.BLOB_STORE_ID?'oidc':'none'},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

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
    const message = err instanceof Error ? err.message : String(err);
    const name = err instanceof Error ? err.name : "Error";
    // #region agent log
    fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H1',location:'api/upload/route.ts:catch',message:'upload threw',data:{name,errorMessage:message.slice(0,400),useBlob:Boolean(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID),onVercel:Boolean(process.env.VERCEL),blobAuth:process.env.BLOB_READ_WRITE_TOKEN?'token':process.env.BLOB_STORE_ID?'oidc':'none'},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    console.error(err);
    return NextResponse.json(
      {
        error: "Upload failed. Try again with WhatsApp .txt export(s).",
        debug: {
          name,
          message: message.slice(0, 400),
          useBlob: Boolean(
            process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID,
          ),
          onVercel: Boolean(process.env.VERCEL),
          blobAuth: process.env.BLOB_READ_WRITE_TOKEN
            ? "token"
            : process.env.BLOB_STORE_ID
              ? "oidc"
              : "none",
        },
      },
      { status: 500 },
    );
  }
}
