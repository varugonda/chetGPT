"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Status = {
  ready: boolean;
  friendName?: string;
  chetCount?: number;
  totalMessages?: number;
  senders?: { name: string; count: number }[];
};

type Props = {
  onReady: (status: Status) => void;
};

export function UploadPanel({ onReady }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [friendName, setFriendName] = useState("Chet");
  const [senders, setSenders] = useState<{ name: string; count: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

    const form = new FormData();
    for (const file of files) {
      form.append("files", file);
    }
    form.append("friendName", friendName);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        if (data.senders) setSenders(data.senders);
        setError(data.error ?? "Upload failed.");
        return;
      }

      onReady({
        ready: true,
        friendName: data.friendName,
        chetCount: data.chetCount,
        totalMessages: data.totalMessages,
        senders: data.senders,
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
