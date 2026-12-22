import type { ScreenRect } from "./types";
import type { ArtefactId } from "./types";
import { Box } from "./boxes/Box";
import { CubeBox } from "./boxes/CubeBox";
import { GuitarBox } from "./boxes/GuitarBox";
import { HandBox } from "./boxes/HandBox";
import { ARTEFACTS } from "./content";
import { RiceBox } from "./rice/RiceBox";

export interface BoxesProps {
  id: ArtefactId;
  from: ScreenRect;
  closing: boolean;
  onClosing: () => void;
  onClosed: () => void;
  /** Close the desktop and return to the desk. */
  onExit: () => void;
  /** Close the desktop and open another artefact. */
  onSwitch: (id: ArtefactId) => void;
}

export default function Boxes({ id, from, closing, onClosing, onClosed, onExit, onSwitch }: BoxesProps) {
  const title = ARTEFACTS.find((a) => a.id === id)?.name ?? "";
  return (
    <Box
      title={title}
      from={from}
      night={id === "laptop"}
      closing={closing}
      onClosing={onClosing}
      onClosed={onClosed}
    >
      {id === "cube" && <CubeBox />}
      {id === "hand" && <HandBox />}
      {id === "guitar" && <GuitarBox />}
      {id === "laptop" && <RiceBox onOpen={onSwitch} onExit={onExit} />}
    </Box>
  );
}
