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
  const [file, setFile] = useState<File | null>(null);
  const [friendName, setFriendName] = useState("Chet");
  const [senders, setSenders] = useState<{ name: string; count: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const senderOptions = useMemo(() => senders, [senders]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Drop in the WhatsApp .txt export first.");
      return;
    }

    setBusy(true);
    setError(null);

    const form = new FormData();
    form.append("file", file);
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
      <h2 className="upload-title">Drop Chet&apos;s WhatsApp export</h2>
      <p className="upload-copy">
        On your phone: open the chat → Export chat → Without media → save the
        .txt. Then tell us which name in the file is Chet.
      </p>

      <form className="upload-form" onSubmit={handleSubmit}>
        <label className="file-drop">
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <span className="file-drop-label">
            {file ? file.name : "Choose .txt export"}
          </span>
        </label>

        <label className="field">
          <span>Chet&apos;s name in the export</span>
          {senderOptions.length > 0 ? (
            <select
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
            >
              {senderOptions.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.count})
                </option>
              ))}
            </select>
          ) : (
            <input
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Chet"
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
