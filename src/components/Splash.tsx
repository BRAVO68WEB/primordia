/**
 * Splash.tsx
 * Opening screen shown when `primordia` is invoked.
 * Renders the wordmark, version, a short animated reveal,
 * then hands off to the flow runner.
 *
 * Usage:
 *   <Splash version="1.0.0" onDone={() => setScreen('flow')} />
 */

import React, { useEffect, useState } from "react";
import { Box, Text, useApp } from "ink";
import { c, sym, colors } from "../theme.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SplashProps {
  version?: string;
  preloader?: () => Promise<unknown>;
  /** Called when the splash animation completes and the tool is ready */
  onDone: () => void;
}

// ─── ASCII wordmark ───────────────────────────────────────────────────────────
// Kept deliberately compact — works in 80-col terminals.

const WORDMARK = [
  "  ██████╗ ██████╗ ██╗███╗   ███╗ ██████╗ ██████╗ ██████╗ ██╗ █████╗ ",
  "  ██╔══██╗██╔══██╗██║████╗ ████║██╔═══██╗██╔══██╗██╔══██╗██║██╔══██╗",
  "  ██████╔╝██████╔╝██║██╔████╔██║██║   ██║██████╔╝██║  ██║██║███████║",
  "  ██╔═══╝ ██╔══██╗██║██║╚██╔╝██║██║   ██║██╔══██╗██║  ██║██║██╔══██║",
  "  ██║     ██║  ██║██║██║ ╚═╝ ██║╚██████╔╝██║  ██║██████╔╝██║██║  ██║",
  "  ╚═╝     ╚═╝  ╚═╝╚═╝╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚═╝╚═╝  ╚═╝",
];

// Compact fallback for narrow terminals
const WORDMARK_COMPACT = [
  "  ┌─────────────────────┐",
  "  │  ◈  p r i m o r d i a  │",
  "  └─────────────────────┘",
];

// ─── Animated reveal stages ───────────────────────────────────────────────────

type Stage =
  | "blank" // 0 — nothing shown
  | "wordmark" // 1 — logo fades in
  | "tagline" // 2 — tagline appears
  | "divider" // 3 — separator line
  | "meta" // 4 — version + runtime info
  | "ready"; // 5 — "ready" prompt, call onDone

const STAGE_DELAYS: Record<Stage, number> = {
  blank: 0,
  wordmark: 1200,
  tagline: 3800,
  divider: 5600,
  meta: 7200,
  ready: 10500,
};

function nextStage(s: Stage): Stage {
  const order: Stage[] = [
    "blank",
    "wordmark",
    "tagline",
    "divider",
    "meta",
    "ready",
  ];
  const idx = order.indexOf(s);
  return order[Math.min(idx + 1, order.length - 1)];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Wordmark({ compact = false }: { compact?: boolean }) {
  const lines = compact ? WORDMARK_COMPACT : WORDMARK;
  return (
    <Box flexDirection="column" marginBottom={1}>
      {lines.map((line, i) => (
        <Text key={i} color={colors.amber}>
          {line}
        </Text>
      ))}
    </Box>
  );
}

function Tagline() {
  return (
    <Box marginLeft={2} marginBottom={1}>
      <Text color={colors.ash}>{"// "}</Text>
      <Text color={colors.bone}>node</Text>
      <Text color={colors.dust}> + </Text>
      <Text color={colors.bone}>typescript</Text>
      <Text color={colors.dust}> project scaffolder</Text>
    </Box>
  );
}

function Divider({ width = 72 }: { width?: number }) {
  return (
    <Box marginLeft={2} marginBottom={1}>
      <Text color={colors.sediment}>{sym.h.repeat(width)}</Text>
    </Box>
  );
}

function Meta({ version }: { version: string }) {
  const nodeVersion = process.version;
  const platform = process.platform;

  return (
    <Box flexDirection="column" marginLeft={2} marginBottom={1}>
      <Box gap={4}>
        <Box gap={1}>
          <Text color={colors.dust}>version</Text>
          <Text color={colors.amberDim}>{version}</Text>
        </Box>
        <Box gap={1}>
          <Text color={colors.dust}>node</Text>
          <Text color={colors.amberDim}>{nodeVersion}</Text>
        </Box>
        <Box gap={1}>
          <Text color={colors.dust}>platform</Text>
          <Text color={colors.amberDim}>{platform}</Text>
        </Box>
      </Box>
    </Box>
  );
}

function ReadyLine() {
  return (
    <Box marginLeft={2} marginTop={1}>
      <Text color={colors.amber}>{sym.active} </Text>
      <Text color={colors.bone}>starting </Text>
      <Text color={colors.lichen}>scaffold flow</Text>
      <Text color={colors.dust}> — press </Text>
      <Text color={colors.slate}>ctrl+c</Text>
      <Text color={colors.dust}> to exit</Text>
    </Box>
  );
}

// ─── Spinner (used during "ready" transition) ─────────────────────────────────

function Spinner({ label }: { label: string }) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFrame((f) => (f + 1) % sym.spinner.length);
    }, 80);
    return () => clearInterval(id);
  }, []);

  return (
    <Box marginLeft={2}>
      <Text color={colors.amber}>{sym.spinner[frame]} </Text>
      <Text color={colors.ash}>{label}</Text>
    </Box>
  );
}

// ─── Main Splash component ────────────────────────────────────────────────────

export function Splash({ version = "1.0.0", onDone, preloader }: SplashProps) {
  const [stage, setStage] = useState<Stage>("blank");
  const [spinning, setSpinning] = useState(false);
  // Detect narrow terminals
  const compact = (process.stdout.columns ?? 80) < 80;

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const order: Stage[] = [
      "blank",
      "wordmark",
      "tagline",
      "divider",
      "meta",
      "ready",
    ];

    // 1. Walk through the visual stages
    order.forEach((s) => {
      const t = setTimeout(() => {
        setStage(s);

        if (s === "ready") {
          setSpinning(true);

          // (async () => {
          //   try {
          //     await preloader?.();
          //   } catch (e) {
          //   } finally {
          //     const done = setTimeout(() => onDone(), 300);
          //     timers.push(done);
          //     setSpinning(false);
          //   }
          // })();
        }
      }, STAGE_DELAYS[s]);

      timers.push(t);
    });

    return () => timers.forEach(clearTimeout);
  }, [onDone, preloader]);

  const show = (s: Stage) => {
    const order: Stage[] = [
      "blank",
      "wordmark",
      "tagline",
      "divider",
      "meta",
      "ready",
    ];
    return order.indexOf(stage) >= order.indexOf(s);
  };

  return (
    <Box flexDirection="column" paddingTop={1} paddingBottom={1}>
      {show("wordmark") && <Wordmark compact={compact} />}
      {show("tagline") && <Tagline />}
      {show("divider") && <Divider />}
      {show("meta") && <Meta version={version} />}
      {show("ready") && !spinning && <ReadyLine />}
      {spinning && <Spinner label="initialising…" />}
    </Box>
  );
}
