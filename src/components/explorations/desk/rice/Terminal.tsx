import { Fragment, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { ArtefactId } from "../types";
import { emblemSvg, INK, percentColor, RICE, svgUrl, SWATCHES } from "./ryoku";
import { current, MEMORY_TOTAL, uptimeNow } from "./vitals";

const EMBLEM = svgUrl(emblemSvg());
const OPENABLE: Record<string, ArtefactId> = { cube: "cube", hand: "hand", guitar: "guitar" };

const HELP: [string, string][] = [
  ["fastfetch", "what this machine is"],
  ["ls", "what’s on the desk"],
  ["open cube", "or hand, or guitar"],
  ["clear", "clear the screen"],
  ["exit", "back to the desk"],
];
/** Offered as you type, the way fish does. */
const COMMANDS = ["fastfetch", "help", "ls", "open cube", "open hand", "open guitar", "clear", "exit", "uname -a", "uptime", "whoami", "date"];

const Rule = ({ title }: { title: string }) => (
  <div className="flex items-center" style={{ gap: "1ch" }}>
    <i className="w-4" style={{ background: INK.red, height: "1.5px" }} />
    <i className="w-4" style={{ background: INK.red, height: "1.5px" }} />
    <b style={{ color: INK.bone }}>{title}</b>
    <i className="flex-1" style={{ background: INK.line, height: "1.5px" }} />
    <i className="w-4" style={{ background: INK.line, height: "1.5px" }} />
  </div>
);

function Value({ children }: { children: string }) {
  const percent = /^(.*\()(\d+)(%.*)$/.exec(children);
  if (!percent) return <>{children}</>;
  return (
    <>
      {percent[1]}
      <span style={{ color: percentColor(Number(percent[2])) }}>{percent[2]}%</span>
      {percent[3].slice(1)}
    </>
  );
}

/**
 * A row's value. The identity rows are fixed facts and print from RICE; the
 * three that genuinely move — CPU load, memory in use, uptime — carry a
 * `data-vital` slot that the slow tick rewrites in place.
 */
function RowValue({ label, value }: { label: string; value: string }) {
  const now = current();
  if (label === "CPU") {
    return (
      <>
        {value} (<span data-vital="cpu" style={{ color: percentColor(now.cpuLoad) }}>{now.cpuLoad}%</span>)
      </>
    );
  }
  if (label === "MEMORY") {
    return (
      <>
        <span data-vital="memused">{now.memoryUsed.toFixed(2)}</span> GiB / {MEMORY_TOTAL.toFixed(2)} GiB (
        <span data-vital="mempct" style={{ color: percentColor(now.memoryPercent) }}>{now.memoryPercent}%</span>)
      </>
    );
  }
  if (label === "UPTIME") {
    return <span data-vital="uptime">{now.uptime}</span>;
  }
  return <Value>{value}</Value>;
}

function Fastfetch() {
  const lines: ReactNode[] = [
    <Fragment key="who">
      <b style={{ color: INK.bone }}>{RICE.user}</b>
      <span style={{ color: INK.muted }}> @ </span>
      <b style={{ color: INK.bone }}>{RICE.host}</b>
    </Fragment>,
    <span key="tagline" style={{ color: INK.muted }}>
      <i className="inline-block" style={{ background: INK.red, width: "1ch", height: "1ch", marginRight: "1ch", verticalAlign: "0.02em" }} />
      <i className="inline-block" style={{ background: INK.red, width: "1ch", height: "1ch", marginRight: "1ch", verticalAlign: "0.02em" }} />
      {RICE.tagline}
    </span>,
  ];
  for (const { title, rows } of RICE.sections) {
    lines.push(<Fragment key={`gap-${title}`}>&nbsp;</Fragment>, <Rule key={`rule-${title}`} title={title} />);
    for (const [key, value] of rows) {
      lines.push(
        <div className="flex" key={`${title}-${key}`}>
          <span className="shrink-0" style={{ color: INK.red, width: "8ch" }}>
            {key}
          </span>
          <span className="tabular-nums">
            <RowValue label={key} value={value} />
          </span>
        </div>,
      );
    }
  }
  lines.push(
    <Fragment key="gap-end">&nbsp;</Fragment>,
    <div key="swatches" className="flex" style={{ gap: "1ch" }}>
      {SWATCHES.map((color) => (
        <i key={color} className="inline-block rounded-card" style={{ background: color, width: "1.15ch", height: "1.15ch" }} />
      ))}
    </div>,
  );

  return (
    <div className="flex flex-col pb-2 lg:flex-row" style={{ columnGap: "4ch", rowGap: "1rem" }}>
      <img src={EMBLEM} alt="" className="shrink-0 self-start" style={{ width: "19ch" }} />
      <div className="min-w-0">
        {lines.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    </div>
  );
}

const Prompt = () => (
  <div className="flex">
    <span
      className="inline-flex items-center rounded-card font-bold"
      style={{ background: INK.promptFill, color: INK.prompt, gap: "0.7ch", padding: "0 1.1ch", lineHeight: 1.45 }}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
        <path d="M1.5 3.2c0-.7.5-1.2 1.2-1.2h3.1c.4 0 .7.1 1 .4l1.1 1.2h5.4c.7 0 1.2.5 1.2 1.2v7.9c0 .7-.5 1.3-1.2 1.3H2.7c-.7 0-1.2-.6-1.2-1.3z" />
      </svg>
      ~
    </span>
  </div>
);

const Lambda = () => (
  <b style={{ color: INK.prompt, marginRight: "1ch" }}>λ</b>
);

interface TerminalProps {
  onOpen: (id: ArtefactId) => void;
  onExit: () => void;
}

export function Terminal({ onOpen, onExit }: TerminalProps) {
  const [entries, setEntries] = useState<{ command?: string; output?: ReactNode }[]>([{ output: <Fastfetch /> }]);
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const history = useRef<string[]>([]);
  const recall = useRef(0);

  useEffect(() => {
    // Bringing up a phone's keyboard unasked would cover the desktop.
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (entries.length !== 1) screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [entries]);

  const suggestion =
    (value && [...history.current].reverse().concat(COMMANDS).find((c) => c.startsWith(value) && c !== value)) || "";

  const run = (line: string) => {
    const command = line.trim();
    if (command) history.current.push(command);
    recall.current = history.current.length;
    setValue("");
    if (command === "clear") return setEntries([]);
    if (command === "exit") return onExit();
    const [word, ...rest] = command.split(/\s+/);
    if (word === "open" && OPENABLE[rest[0]]) return onOpen(OPENABLE[rest[0]]);
    setEntries((all) => [...all, { command, output: answer(word, rest, command) }]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const atEnd = input.current!.selectionStart === value.length;
    if (e.key === "Enter") run(value);
    else if (suggestion && ((e.key === "ArrowRight" && atEnd) || (e.key === "Tab" && !e.shiftKey))) {
      e.preventDefault();
      setValue(suggestion);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const past = history.current;
      recall.current = Math.min(past.length, Math.max(0, recall.current + (e.key === "ArrowUp" ? -1 : 1)));
      setValue(past[recall.current] ?? "");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    }
  };

  return (
    <div
      ref={screen}
      data-scrolls
      onClick={() => !window.getSelection()?.toString() && input.current?.focus({ preventScroll: true })}
      className="absolute inset-0 cursor-text overflow-y-auto overscroll-contain p-2 sm:p-4"
      style={{ lineHeight: 1.5, scrollbarWidth: "none" }}
    >
      {entries.map(({ command, output }, i) => (
        <div key={i} className="mb-1">
          {command !== undefined && (
            <>
              <Prompt />
              <div>
                <Lambda />
                {command}
              </div>
            </>
          )}
          {output}
        </div>
      ))}
      <Prompt />
      <div className="relative flex">
        <Lambda />
        <div className="relative grow">
          <span aria-hidden className="absolute inset-0 whitespace-pre" style={{ color: INK.muted }}>
            <span className="invisible">{value}</span>
            {suggestion.slice(value.length)}
          </span>
          <input
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Terminal. Type help to see what works."
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="relative w-full bg-transparent caret-ink"
            style={{ color: COMMANDS.some((c) => c.split(" ")[0] === value.trim().split(" ")[0]) ? INK.bone : INK.text }}
          />
          {!value && entries.length < 2 && (
            <span aria-hidden className="pointer-events-none absolute left-1" style={{ color: INK.muted }}>
              try help
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function answer(word: string, rest: string[], command: string): ReactNode {
  const kernel = RICE.sections[1].rows[1][1].replace("Linux ", "");
  switch (word) {
    case "":
      return null;
    case "help":
      return (
        <div className="grid" style={{ gridTemplateColumns: "12ch 1fr", columnGap: "1ch" }}>
          {HELP.map(([name, about]) => (
            <div key={name} className="contents">
              <span style={{ color: INK.red }}>{name}</span>
              <span>{about}</span>
            </div>
          ))}
        </div>
      );
    case "fastfetch":
    case "neofetch":
      return <Fastfetch />;
    case "ls":
      return <div style={{ color: INK.bone }}>cube&nbsp;&nbsp;guitar&nbsp;&nbsp;hand&nbsp;&nbsp;laptop</div>;
    case "open":
      return rest[0] === "laptop" ? "You’re already in it." : `open: no artefact called “${rest.join(" ")}”`;
    case "whoami":
      return RICE.user;
    case "hostname":
      return RICE.host;
    case "pwd":
      return `/home/${RICE.user}`;
    case "uptime":
      return (
        <span>
          up <span data-vital="uptime">{uptimeNow()}</span>
        </span>
      );
    case "date":
      return new Date().toString().replace(/ \(.*\)$/, "");
    case "uname":
      return rest[0] === "-a" ? `Linux ${RICE.host} ${kernel} x86_64 GNU/Linux` : "Linux";
    case "echo":
      return rest.join(" ") || <>&nbsp;</>;
    case "sudo":
      return "visitor is not in the sudoers file.";
    case "btw":
      return "I use Arch.";
    default:
      return (
        <span>
          <span style={{ color: INK.red }}>fish: Unknown command: {word}</span>
          {command.length < 24 && <span style={{ color: INK.muted }}> (try help)</span>}
        </span>
      );
  }
}
