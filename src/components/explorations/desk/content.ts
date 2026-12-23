import type { ArtefactId } from "./types";

export interface ArtefactCopy {
  id: ArtefactId;
  /** Used in the navigation. */
  short: string;
  name: string;
  about: string;
  /** What the button does. */
  action: string;
  /** Where the written record for this object lives, when it is not the card.
     The card stays one line and points; the record keeps the story. */
  record?: { href: string; label: string };
}

export const INTRO = "Four things from my desk.";

/* On a touch screen the desk's tap-to-open has no hover to lean on, so the
   one line stays; with a pointer the scene answers the scroll and the four
   buttons say what opens, so the desktop needs no instruction. */
export const HINT = {
  coarse: "Tap one to open it.",
};

export const ARTEFACTS: ArtefactCopy[] = [
  {
    id: "cube",
    short: "Cube",
    name: "Rubik’s cube",
    about: "It solves itself as you move.",
    action: "Open the cube",
  },
  {
    id: "hand",
    short: "Hand",
    name: "Robot hand",
    about: "A robot hand that moves blocks from one tray to the other, then puts them all back.",
    action: "Take the controls",
  },
  {
    id: "guitar",
    short: "Guitar",
    name: "Guitar",
    about: "In tune and plugged in.",
    action: "Play the guitar",
  },
  {
    id: "laptop",
    short: "Laptop",
    name: "Laptop",
    about: "RYOKU, my hand-built Arch desktop, running on Hyprland.",
    action: "Open the desktop",
    record: {
      href: "/explorations#ryoku",
      label: "the Arch investigation entry",
    },
  },
];
