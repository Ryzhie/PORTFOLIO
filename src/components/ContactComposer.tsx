"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { StarBorder } from "./bits/EffectPrimitives";

export function ContactComposer() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { playTick } = useExperienceSettings();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.includes("@") || !message.trim()) {
      playTick(180, 0.14);
      setError("Add your name, a valid email, and a message.");
      return;
    }
    playTick(920, 0.1);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
    const subject = encodeURIComponent(`Hello from ${name.trim()}`);
    const body = encodeURIComponent(`${message.trim()}\n\n— ${name.trim()}\n${email.trim()}`);
    window.location.href = `mailto:ryzhe.the.one@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <form onSubmit={submit} className="contact-composer">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Fold / send</p>
          <h3 className="mt-1 font-serif text-2xl text-ink">Start a conversation.</h3>
        </div>
        <span className="font-mono text-[10px] text-ink-muted">MAILTO / READY</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" aria-label="Your name" className="contact-input" />
        <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email" type="email" aria-label="Your email" className="contact-input" />
      </div>
      <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="What would you like to talk about?" aria-label="Message" rows={5} className="contact-input mt-3 resize-y" />
      {error && <p role="alert" className="mt-2 font-mono text-[10px] text-accent">{error}</p>}
      <StarBorder className="mt-4">
        <button type="submit" className="inline-flex items-center gap-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink transition-colors hover:text-accent">
          Open email <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </StarBorder>
    </form>
  );
}
