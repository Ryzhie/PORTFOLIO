import type { HobbyLevel } from "@/content/hobbies";

const ORDER: HobbyLevel[] = ["Exploring", "Familiar", "Practised"];

/**
 * The profile's three levels, as three marks rather than a badge: filled marks
 * count up with the level, so the same word is also readable as a position.
 */
export function LevelMark({ level }: { level: HobbyLevel }) {
  const filled = ORDER.indexOf(level) + 1;

  return (
    <p className="flex items-center gap-2">
      <span aria-hidden="true" className="flex items-center gap-1">
        {ORDER.map((step, index) => (
          <span
            key={step}
            className={`block h-2 w-2 border ${
              index < filled ? "border-accent bg-accent" : "border-rule-strong"
            }`}
          />
        ))}
      </span>
      <span className="text-small text-ink-secondary">{level}</span>
    </p>
  );
}
