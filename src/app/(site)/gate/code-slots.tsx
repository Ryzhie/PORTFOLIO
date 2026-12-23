'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { verifyGate } from './actions';
import './code-slots.css';

/**
 * CodeSlots — ReactBits (reactbits.dev/text-animations/code-slots), re-cut.
 *
 * Six slots, one real input behind them: the field a screen reader meets is a
 * single labelled input with `one-time-code` autocomplete and a numeric keypad,
 * not six unlabelled boxes to tab through. The slots are the display, and they
 * are the only thing the effect is allowed to own; `status` drives success and
 * failure, and `onComplete` verifies against the server rather than in the
 * browser, where the answer would be readable.
 */

const LENGTH = 6;

type Status = 'idle' | 'checking' | 'error' | 'unlocked';

export function CodeSlots({ alreadyOpen = false }: { alreadyOpen?: boolean }) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<Status>(alreadyOpen ? 'unlocked' : 'idle');
  const [message, setMessage] = useState(
    alreadyOpen ? 'A code was accepted on this device.' : ''
  );
  const [struck, setStruck] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const strikeTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (strikeTimer.current !== null) window.clearTimeout(strikeTimer.current);
    };
  }, []);

  const complete = async (code: string) => {
    setStatus('checking');
    setMessage('Checking.');
    const result = await verifyGate(code);
    setMessage(result.message);
    if (result.ok) {
      setStatus('unlocked');
      return;
    }
    setStatus('error');
    setDigits('');
    setStruck(-1);
    inputRef.current?.focus();
  };

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'unlocked' || status === 'checking') return;
    const next = event.target.value.replace(/\D/g, '').slice(0, LENGTH);
    setDigits(next);
    /* Each digit is a strike on the cell that receives it: the cell dips for
       the length of the strike, so a fast code walks the row cell by cell. */
    if (next.length > digits.length) {
      setStruck(next.length - 1);
      if (strikeTimer.current !== null) window.clearTimeout(strikeTimer.current);
      strikeTimer.current = window.setTimeout(() => setStruck(-1), 110);
    } else if (next.length < digits.length) {
      setStruck(-1);
    }
    if (status === 'error') setStatus('idle');
    if (next.length === LENGTH) void complete(next);
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (status === 'unlocked' || status === 'checking') return;
    /* A short code is a user error, not an unavailable control: the key stays
       live and the field says what is missing, rather than a disabled button
       that answers nothing (WCAG 3.3.1, and the native-disabled tooltip trap).
       The server does the real validating either way. */
    if (digits.length !== LENGTH) {
      setMessage(`${LENGTH - digits.length} more ${LENGTH - digits.length === 1 ? 'digit' : 'digits'}.`);
      inputRef.current?.focus();
      return;
    }
    void complete(digits);
  };

  return (
    <form className="gate" data-status={status} onSubmit={onSubmit}>
      <span className="gate-label-row">
        <label className="gate-label text-caption text-ink-muted" htmlFor="gate-code">
          Six digits
        </label>
        <span className="gate-lamp hw-led" aria-hidden="true" />
      </span>

      <div className="gate-row hw-panel">
        {Array.from({ length: LENGTH }, (_, index) => (
          <span
            key={index}
            className="gate-slot hw-well display text-heading text-ink"
            data-filled={digits[index] ? 'true' : 'false'}
            data-struck={index === struck ? 'true' : undefined}
            aria-hidden="true"
          >
            {digits[index] ?? ''}
          </span>
        ))}
        <input
          id="gate-code"
          ref={inputRef}
          className="gate-input text-body"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCapitalize="off"
          autoCorrect="off"
          enterKeyHint="done"
          spellCheck={false}
          maxLength={LENGTH}
          value={digits}
          onChange={onChange}
          disabled={status === 'unlocked'}
          aria-describedby="gate-status"
          aria-invalid={status === 'error' ? true : undefined}
        />
      </div>

      <p id="gate-status" role="status" className="gate-message text-small text-ink-secondary">
        {message}
      </p>

      {status === 'unlocked' ? (
        <Link href="/" className="gate-enter text-small text-ink">
          Back to the index
        </Link>
      ) : (
        <button
          type="submit"
          className="gate-submit hw-key text-small text-ink"
        >
          Check code
        </button>
      )}
    </form>
  );
}
