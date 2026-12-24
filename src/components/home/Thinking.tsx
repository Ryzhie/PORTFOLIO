import { homeModule } from "@/content/home";
import { SlipHead } from "./SlipHead";

/**
 * Branch 03 — three settled slips of the method, each on its own rail with a
 * dead-square leaf. The fourth movement is retired from the homepage's
 * numbered slips (QM ruling 24 Dec); the binding list is 01–03.
 */
export function Thinking() {
  const { thinking } = homeModule;
  const movements = thinking.movements.slice(0, 3);

  return (
    <section className="slip-section slip-thinking" aria-labelledby="thinking-heading">
      <SlipHead address="03" headingId="thinking-heading">
        {thinking.title}
      </SlipHead>

      <div className="slip-field slip-field--grid" aria-hidden="true" />

      <ol className="slip-leaves slip-leaves--notes">
        {movements.map((movement, index) => (
          <li key={movement.title} className="slip-leaf slip-leaf--note">
            <span className="slip-leaf-node" aria-hidden="true" />
            <h3 className="slip-leaf-title display text-title text-ink">
              <span className="slip-leaf-addr font-mono text-caption">
                {`03-${index + 1}`}
              </span>
              {movement.title}
            </h3>
            <p className="slip-leaf-copy mt-4 max-w-brief text-body text-ink-secondary">
              {movement.body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
