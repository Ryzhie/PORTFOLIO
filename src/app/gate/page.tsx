"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

export default function GatePage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { playTick } = useExperienceSettings();
  const router = useRouter();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    playTick(720, 0.05);
    setBusy(true);
    setError("");
    const response = await fetch("/api/gate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    if (response.ok) {
      playTick(980, 0.12);
      router.push("/");
    } else {
      playTick(180, 0.16);
      setCode("");
      setError("That code did not work.");
      setBusy(false);
    }
  };

  return (
    <main className="gate-screen">
      <div className="gate-shell">
        <div className="gate-topline">
          <span>RYZHE / PRIVATE BUILD</span>
          <span>ACCESS 01 / 06</span>
        </div>
        <section className="gate-frame" aria-labelledby="gate-title">
          <div className="gate-frame-index">ARCHIVE // EARLY ACCESS</div>
          <div className="gate-monogram" aria-hidden="true"><span />RYZHE</div>
          <div className="gate-copy">
            <p className="gate-kicker">A living archive by Rishi Patel</p>
            <h1 id="gate-title">Enter <em>the archive.</em></h1>
            <p className="gate-intro">A private build of the personal site. Six digits open the door.</p>
          </div>
          <form className="gate-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="gate-code">Six digit access code</label>
            <div className={`gate-slots ${error ? "gate-shake" : ""}`}>
              {Array.from({ length: 6 }, (_, index) => <span key={index}>{code[index] ? "•" : "_"}</span>)}
              <input id="gate-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => { const next = event.target.value.replace(/\D/g, ""); if (next !== code) playTick(520 + next.length * 36, 0.045); setCode(next); setError(""); }} aria-describedby={error ? "gate-error" : undefined} />
            </div>
            <button className="gate-submit" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Unlock archive"}<span aria-hidden="true">↗</span></button>
          </form>
          {error && <p id="gate-error" role="alert" className="gate-error">{error}</p>}
          <div className="gate-meta"><span>STATUS / LOCKED</span><span>NO INDEX / NO TRACE</span></div>
        </section>
        <div className="gate-footline"><span>© RYZHE</span><span>KEEP LOOKING</span><span>EST. 2026</span></div>
      </div>
    </main>
  );
}
