/**
 * theme.ts
 * Single source of truth for all Primordia visual tokens.
 * Import this everywhere — never hardcode colors inline.
 */

import chalk from "chalk";

// ─── Raw hex tokens ───────────────────────────────────────────────────────────

export const colors = {
  // Backgrounds
  void:      "#0E0C09",  // terminal background
  obsidian:  "#1A1610",  // panel / card background
  sediment:  "#2E2820",  // borders, dividers
  charcoal:  "#3A3228",  // subtle borders, inactive

  // Text
  bone:      "#E8DFC8",  // primary text
  ash:       "#7A6E5A",  // secondary / dim text
  dust:      "#5A5040",  // very muted, hints

  // Brand
  amber:     "#C8A86B",  // brand · active prompt · cursor · logo
  amberDim:  "#8A6B35",  // muted amber, inactive
  amberHi:   "#DEC48E",  // hover / highlight amber

  // Semantic accents
  lichen:    "#8FB89A",  // success · done · checkmark
  slate:     "#7B9BAD",  // info · selection · hint
  ember:     "#C47A4A",  // warning · error · validation
  emberDim:  "#7A3E22",  // muted error
} as const;

export type ColorToken = keyof typeof colors;

// ─── Chalk instances (pre-bound, reuse everywhere) ────────────────────────────

export const c = {
  // Text colors
  primary:    chalk.hex(colors.bone),
  secondary:  chalk.hex(colors.ash),
  dim:        chalk.hex(colors.dust),

  // Brand
  brand:      chalk.hex(colors.amber),
  brandDim:   chalk.hex(colors.amberDim),
  brandHi:    chalk.hex(colors.amberHi),

  // Semantic
  success:    chalk.hex(colors.lichen),
  info:       chalk.hex(colors.slate),
  warning:    chalk.hex(colors.ember),
  error:      chalk.hex(colors.ember).bold,

  // Borders (for box-drawing chars)
  border:     chalk.hex(colors.sediment),
  borderDim:  chalk.hex(colors.charcoal),

  // Combinations
  label:      chalk.hex(colors.ash),
  value:      chalk.hex(colors.bone).bold,
  prompt:     chalk.hex(colors.amber).bold,
  hint:       chalk.hex(colors.dust).italic,
  code:       chalk.hex(colors.slate),
  muted:      chalk.hex(colors.dust),
} as const;

// ─── Symbols ──────────────────────────────────────────────────────────────────

export const sym = {
  // Prompt / state indicators
  active:    "◆",   // amber  — active prompt
  done:      "✔",   // lichen — completed step
  error:     "✘",   // ember  — error
  info:      "◈",   // amber  — logo / info mark
  arrow:     "›",   // muted  — list arrow
  pipe:      "│",   // border
  dot:       "·",   // separator

  // Box drawing
  tl:  "┌",  tr:  "┐",
  bl:  "└",  br:  "┘",
  h:   "─",  v:   "│",
  ml:  "├",  mr:  "┤",
  mt:  "┬",  mb:  "┴",
  cross: "┼",

  // Spinner frames
  spinner: ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"],
} as const;

// ─── Spacing helpers ──────────────────────────────────────────────────────────

export const sp = {
  indent:   "  ",        // 2 spaces — standard indent
  indent2:  "    ",      // 4 spaces
  gap:      "\n",        // single blank line
  divider:  (width = 36) => c.border(sym.h.repeat(width)),
} as const;

// ─── Styled primitives ────────────────────────────────────────────────────────

/** Render a box-drawn panel with a title */
export function panel(title: string, width = 38): string {
  const inner = width - 2;
  const pad = " ".repeat(Math.max(0, inner - title.length - 2));
  const top    = c.border(sym.tl + sym.h.repeat(inner) + sym.tr);
  const middle = c.border(sym.v) + "  " + c.brand(title) + pad + c.border(sym.v);
  const bottom = c.border(sym.bl + sym.h.repeat(inner) + sym.br);
  return [top, middle, bottom].join("\n");
}

/** Render a key → value row */
export function kv(key: string, value: string): string {
  return `${c.label(key.padEnd(18))}${c.value(value)}`;
}

/** Render an active prompt line */
export function promptLine(question: string): string {
  return `${c.brand(sym.active)} ${c.primary(question)}`;
}

/** Render a completed step */
export function doneLine(label: string, answer: string): string {
  return `${c.success(sym.done)} ${c.secondary(label)} ${c.dim("…")} ${c.primary(answer)}`;
}

/** Render an error line */
export function errorLine(msg: string): string {
  return `${c.error(sym.error)} ${c.warning(msg)}`;
}

/** Render a hint line (indented) */
export function hintLine(text: string): string {
  return `${sp.indent}${c.hint(text)}`;
}
