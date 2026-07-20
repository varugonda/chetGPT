"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Status = {
  ready: boolean;
  friendName?: string;
  chetCount?: number;
  totalMessages?: number;
  senders?: { name: string; count: number }[];
  adminRequired?: boolean;
};

type Props = {
  onReady: (status: Status) => void;
  adminRequired?: boolean;
};

const SECRET_KEY = "chetgpt-admin-secret";

export function getAdminSecret(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(SECRET_KEY) ?? "";
}

export function setAdminSecret(value: string) {
  if (typeof window === "undefined") return;
  if (value) sessionStorage.setItem(SECRET_KEY, value);
  else sessionStorage.removeItem(SECRET_KEY);
}

export function adminHeaders(): HeadersInit {
  const secret = getAdminSecret();
  return secret ? { "x-admin-secret": secret } : {};
}

export function UploadPanel({ onReady, adminRequired }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [friendName, setFriendName] = useState("Chet");
  const [adminSecret, setAdminSecretState] = useState("");
  const [senders, setSenders] = useState<{ name: string; count: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAdminSecretState(getAdminSecret());
  }, []);

  const senderOptions = useMemo(() => senders, [senders]);
  const fileLabel = useMemo(() => {
    if (files.length === 0) return "Choose one or more .txt exports";
    if (files.length === 1) return files[0].name;
    return `${files.length} files: ${files.map((f) => f.name).join(", ")}`;
  }, [files]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (files.length === 0) {
      setError("Drop in at least one WhatsApp .txt export.");
      return;
    }

    setBusy(true);
    setError(null);
    setAdminSecret(adminSecret);

    const form = new FormData();
    for (const file of files) {
      form.append("files", file);
    }
    form.append("friendName", friendName);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: adminHeaders(),
        body: form,
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.senders) setSenders(data.senders);
        const detail =
          typeof data.debug?.message === "string" ? data.debug.message : null;
        // #region agent log
        fetch('http://127.0.0.1:7777/ingest/78e91132-4c7a-4564-89c9-581a6b5e5749',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'a33534'},body:JSON.stringify({sessionId:'a33534',runId:'upload',hypothesisId:'H3',location:'UploadPanel.tsx:res-not-ok',message:'upload API non-OK',data:{status:res.status,error:data.error??null,debug:data.debug??null,host:typeof window!=='undefined'?window.location.host:null},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        try {
          sessionStorage.setItem(
            "chetgpt-last-upload-error",
            JSON.stringify({
              status: res.status,
              error: data.error ?? null,
              debug: data.debug ?? null,
              at: Date.now(),
            }),
          );
        } catch {
          /* ignore */
        }
        setError(
          detail
            ? `${data.error ?? "Upload failed."} — ${detail}`
            : (data.error ?? "Upload failed."),
        );
        return;
      }

      onReady({
        ready: true,
        friendName: data.friendName,
        chetCount: data.chetCount,
        totalMessages: data.totalMessages,
        senders: data.senders,
        adminRequired,
      });
    } catch {
      setError("Network hiccup — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="upload-panel">
      <p className="upload-kicker">Step 1 · Feed the beast</p>
      <h2 className="upload-title">Drop Chet&apos;s WhatsApp export(s)</h2>
      <p className="upload-copy">
        Export one or more chats (Without media). You can select multiple .txt
        files — we&apos;ll merge Chet&apos;s lines into one brain. If his name
        differs across chats, comma-separate them (e.g.{" "}
        <em>Chet, Chet W.</em>).
      </p>

      <form className="upload-form" onSubmit={handleSubmit}>
        <label className="file-drop">
          <input
            type="file"
            accept=".txt,text/plain"
            multiple
            onChange={(e) =>
              setFiles(e.target.files ? Array.from(e.target.files) : [])
            }
          />
          <span className="file-drop-label">{fileLabel}</span>
        </label>

        <label className="field">
          <span>Chet&apos;s name(s) in the export</span>
          {senderOptions.length > 0 ? (
            <div className="sender-picks">
              {senderOptions.map((s) => {
                const checked = friendName
                  .split(",")
                  .map((n) => n.trim())
                  .includes(s.name);
                return (
                  <label key={s.name} className="sender-pick">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const current = friendName
                          .split(",")
                          .map((n) => n.trim())
                          .filter(Boolean);
                        const next = checked
                          ? current.filter((n) => n !== s.name)
                          : [...current, s.name];
                        setFriendName(next.join(", "));
                      }}
                    />
                    <span>
                      {s.name}{" "}
                      <em>({s.count})</em>
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <input
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Chet, Chet W."
              autoComplete="off"
            />
          )}
        </label>

        {adminRequired && (
          <label className="field">
            <span>Admin secret</span>
            <input
              type="password"
              value={adminSecret}
              onChange={(e) => setAdminSecretState(e.target.value)}
              placeholder="Required to upload on this deploy"
              autoComplete="current-password"
            />
          </label>
        )}

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? "Reading the chat…" : "Build chetGPT brain"}
        </button>
      </form>
    </section>
  );
}

export function useBrainStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/status");
        const data = await res.json();
        if (!cancelled) setStatus(data);
      } catch {
        if (!cancelled) setStatus({ ready: false });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { status, setStatus, loading };
}
