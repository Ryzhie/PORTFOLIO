"use client";

import { FormEvent, useState } from "react";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

export default function GatePage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { playTick } = useExperienceSettings();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    playTick(720, 0.035);
    setBusy(true);
    setError("");
    const response = await fetch("/api/gate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    if (response.ok) {
      playTick(980, 0.08);
      window.location.assign("/");
    } else {
      playTick(180, 0.12);
      setCode("");
      setError("That code did not work.");
      setBusy(false);
    }
  };

  return (
    <main className="gate-screen">
      <div className="gate-panel liquid-glass">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">RYZHE / PRIVATE BUILD</p>
        <h1 className="mt-5 font-serif text-5xl text-ink">Enter the archive.</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-secondary">This is an early version of the living archive. Enter the access code to continue.</p>
        <form className="mt-8" onSubmit={submit}>
          <label className="sr-only" htmlFor="gate-code">Access code</label>
          <input id="gate-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => { const next = event.target.value.replace(/\D/g, ""); if (next !== code) playTick(520 + next.length * 24, 0.018); setCode(next); setError(""); }} className={`gate-code ${error ? "gate-shake" : ""}`} placeholder="• • • • • •" aria-describedby={error ? "gate-error" : undefined} />
          <button className="mt-4 w-full rule-all px-4 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink transition hover:border-accent hover:text-accent disabled:opacity-50" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Unlock archive"}</button>
        </form>
        {error && <p id="gate-error" role="alert" className="mt-3 font-mono text-[11px] text-accent">{error}</p>}
      </div>
    </main>
  );
}
