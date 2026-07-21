"use client";

import { useEffect, useRef, useState } from "react";
import { Chat } from "@/components/Chat";
import {
  UploadPanel,
  adminHeaders,
  useBrainStatus,
} from "@/components/UploadPanel";

const REVEAL_TAPS = 5;
const TAP_WINDOW_MS = 2500;

export default function Home() {
  const { status, setStatus, loading } = useBrainStatus();
  const [resetting, setResetting] = useState(false);
  const [showReupload, setShowReupload] = useState(false);
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
    };
  }, []);

  function onLogoTap() {
    if (showReupload) return;
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    if (tapCount.current >= REVEAL_TAPS) {
      tapCount.current = 0;
      setShowReupload(true);
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapCount.current = 0;
    }, TAP_WINDOW_MS);
  }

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
      setShowReupload(false);
      setStatus({ ready: false, adminRequired: status?.adminRequired });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <button
          type="button"
          className="sidebar-brand"
          onClick={onLogoTap}
          aria-label="chetGPT"
        >
          <span className="logo-mark">c</span>
          <span>
            <span className="logo-name">chetGPT</span>
            <span className="logo-tag">definitely not ChatGPT</span>
          </span>
        </button>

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
              {showReupload && (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={resetBrain}
                  disabled={resetting}
                >
                  {resetting ? "Wiping…" : "Re-upload chat"}
                </button>
              )}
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
