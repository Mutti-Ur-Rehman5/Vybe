// Shared Spatial UI tokens (Kids Mode + Admin Portal).
// Class strings compose the `.ks-*` primitives defined once in index.css.
// Radius is always left to Tailwind (`rounded-3xl` / `rounded-full`) so no
// radius utility ever fights a component rule. Adult Mode never opts in.

export const spatial = {
  panel: "ks-glass ks-panel rounded-3xl",
  raised: "ks-glass ks-raised rounded-3xl",
  strong: "ks-glass ks-glass-strong ks-panel rounded-3xl",
  floating: "ks-glass ks-floating rounded-3xl",
  pill: "ks-glass ks-raised rounded-full",
  button: "ks-glass ks-glass-strong ks-btn ks-focusable rounded-full",
  chip: "ks-glass ks-panel ks-focusable rounded-full",
  hoverLift: "ks-hover-lift",
  focusable: "ks-focusable",
}

export const spatialTilt = {
  enabled: "(hover: hover) and (pointer: fine)",
  reduced: "(prefers-reduced-motion: reduce)",
}
