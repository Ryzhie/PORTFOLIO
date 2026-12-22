import { css } from "../css";

/**
 * The RYOKU desktop. Everything the terminal prints comes from here, straight
 * from fastfetch, so this is the only file to edit when the machine changes.
 */
export const RICE = {
  user: "ryzhe",
  host: "pzyche",
  tagline: "RYOKU · a hand-built Arch desktop",
  sections: [
    {
      title: "VITALS",
      rows: [
        ["CPU", "11th Gen Intel(R) Core(TM) i7-1185G7 (8) @ 4.80 GHz"],
        ["GPU", "NVIDIA T500"],
        ["GPU", "Intel Iris Xe Graphics @ 1.35 GHz [Integrated]"],
        ["MEMORY", "24.71 GiB / 46.75 GiB (53%)"],
        ["DISK", "410.04 GiB / 849.06 GiB (48%) - btrfs"],
      ],
    },
    {
      title: "SYSTEM",
      rows: [
        ["OS", "Arch Linux x86_64"],
        ["KERNEL", "Linux 7.3.6-arch1-2"],
        ["WM", "Hyprland 0.57.2 (Wayland)"],
        ["SHELL", "fish 4.9.3"],
        ["PKGS", "36 (flatpak-system), 20 (flatpak-user), 1254 (pacman)"],
      ],
    },
    {
      title: "SESSION",
      rows: [
        ["UPTIME", "1 day, 7 hours, 19 mins"],
        ["TERM", "kitty 0.51.1"],
      ],
    },
  ],
} as const;

/** Ryoku's own terminal colours. */
export const INK = {
  black: css(0x000000),
  bone: css(0xf3ede1),
  text: css(0xd9d3c6),
  muted: css(0x8f8770),
  line: css(0x3a2e24),
  red: css(0xe2342a),
  green: css(0x7fbf6a),
  yellow: css(0xd9a441),
  prompt: css(0xeca75b),
  promptFill: css(0x23252e),
} as const;

/** The eight terminal colours along the bottom of fastfetch. */
export const SWATCHES = [
  css(0x4a4a4a),
  css(0xe2342a),
  css(0xa3c293),
  css(0xeca75b),
  css(0x8aa9cc),
  css(0xc98a9b),
  css(0x93d4e0),
  css(0xf1f3e4),
];

/** fastfetch colours a percentage by how full it is. */
export function percentColor(percent: number) {
  return percent < 50 ? INK.green : percent < 80 ? INK.yellow : INK.red;
}

/** 力, "power", as strokes, so it looks the same whatever fonts are installed. */
export const CHIKARA = "M15 33H82C82 57 80 73 74 81C71 85 64 84 55 80M47 10C47 40 42 67 12 89";

/** A torii in front of a setting sun, inside a key-pattern ring. */
export function emblemSvg(): string {
  const keys = Array.from(
    { length: 28 },
    (_, i) =>
      `<path transform="rotate(${((i * 360) / 28).toFixed(2)} 120 120)" d="M112 38V25H129V34H119"/>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480">
<defs><clipPath id="s"><path d="M96 40H210V104H96ZM96 109H210V115H96ZM96 121H210V125H96ZM96 132H210V135H96Z"/></clipPath>
<mask id="m"><path fill="${css(0xffffff)}" d="M0 0H240V240H0Z"/><path fill="${css(0x000000)}" d="M28 62C64 80 124 86 170 80L166 104C120 110 70 104 30 86ZM54 88H80V212H54ZM118 92H146V212H118ZM46 104H160V122H46ZM40 200H160V240H40ZM170 170H226V226H170Z"/></mask></defs>
<g mask="url(#m)" fill="none" stroke="${INK.bone}"><circle cx="120" cy="120" r="100" stroke-width="4"/><circle cx="120" cy="120" r="79" stroke-width="4"/><g stroke-width="3.4">${keys}</g></g>
<circle cx="150" cy="94" r="42" fill="${INK.red}" clip-path="url(#s)"/>
<g fill="${INK.bone}"><path d="M30 66C68 84 124 90 168 84L163 97C120 103 72 97 36 81Z"/><path d="M40 86C72 99 120 105 160 100L158 106C120 111 74 105 42 92Z"/><path d="M59 98L73 101V204H57ZM123 105L138 105L141 204H125Z"/><path d="M50 112L154 117V126L50 121Z"/><path d="M94 104H104V118H94ZM46 204H156V211H46Z"/></g>
<rect x="176" y="176" width="44" height="44" rx="7" fill="${INK.red}"/>
<path transform="translate(182 182) scale(.32)" d="${CHIKARA}" fill="none" stroke="${css(0x1a0b08)}" stroke-width="12" stroke-linejoin="round" stroke-linecap="square"/>
</svg>`;
}

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
