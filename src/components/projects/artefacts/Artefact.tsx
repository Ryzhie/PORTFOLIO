import { Arm } from "./Arm";
import { Laptop } from "./Laptop";
import "./artefacts.css";

export type ArtefactKind = "laptop" | "arm";

/**
 * Ware on the register's shelf: one drawn object per record, standing in the
 * gutter beside the row it belongs to. It is decoration on purpose — the
 * record's own words carry the meaning — so it is hidden from assistive
 * technology and only ever appears where a gutter exists.
 */
export function Artefact({ kind }: { kind: ArtefactKind }) {
  return (
    <span className="af-slot" aria-hidden="true">
      {kind === "laptop" ? <Laptop /> : <Arm />}
    </span>
  );
}
