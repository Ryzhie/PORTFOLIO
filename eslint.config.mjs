// ESLint flat config — standard Next.js 16 setup (eslint-config-next core-web-vitals + typescript).
// The four react-hooks families below are set to "warn": the 36 pre-existing findings they
// report across the tree are tracked baseline debt (THE INQUISITOR's register), not new errors.
// Any file a seam thread rewrites wholesale must leave lint-clean at the standard (error) level.
// `public/` is the static-asset folder, not code: the vendored shelf runtime
// (three.js r165 and the Inter subsets) lives there byte-exact from upstream
// and is never linted — the way a shipped font or texture is never linted.
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default [
  ...nextVitals,
  ...nextTs,
  {
    ignores: ["public/**"],
  },
  {
    rules: {
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/use-memo": "warn",
      "react-hooks/immutability": "warn",
    },
  },
];
