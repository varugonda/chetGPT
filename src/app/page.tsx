"use client";

import { useState } from "react";
import { Chat } from "@/components/Chat";
import {
  UploadPanel,
  adminHeaders,
  useBrainStatus,
} from "@/components/UploadPanel";

export default function Home() {
  const { status, setStatus, loading } = useBrainStatus();
  const [resetting, setResetting] = useState(false);

  async function resetBrain() {
    setResetting(true);
    try {
      const res = await fetch("/api/status", {
        method: "DELETE",
        headers: adminHeaders(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        window.alert(data.error ?? "Could not clear brain.");
        return;
      }
      setStatus({ ready: false, adminRequired: status?.adminRequired });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="logo-mark">c</span>
          <div>
            <p className="logo-name">chetGPT</p>
            <p className="logo-tag">definitely not ChatGPT</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button type="button" className="nav-item is-active">
            New chat
          </button>
          <p className="nav-hint">
            Satirical friend-simulator. Powered by WhatsApp archaeology and
            GPT-4o-mini.
          </p>
        </nav>

        <div className="sidebar-foot">
          {status?.ready && (
            <>
              <p className="stat">
                <strong>{status.chetCount}</strong> {status.friendName} lines
                loaded
              </p>
              <button
                type="button"
                className="ghost-btn"
                onClick={resetBrain}
                disabled={resetting}
              >
                {resetting ? "Wiping…" : "Re-upload chat"}
              </button>
            </>
          )}
        </div>
      </aside>

      <main className="main">
        {loading ? (
          <div className="loading-state">Warming up chetGPT…</div>
        ) : status?.ready ? (
          <Chat friendName={status.friendName ?? "Chet"} />
        ) : (
          <div className="hero">
            <div className="hero-copy">
              <h1 className="hero-brand">chetGPT</h1>
              <p className="hero-line">
                ChatGPT&apos;s less employed cousin — trained on one group chat
                and zero shame.
              </p>
            </div>
            <UploadPanel
              onReady={setStatus}
              adminRequired={status?.adminRequired}
            />
          </div>
        )}
      </main>
    </div>
  );
}
