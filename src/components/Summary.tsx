/**
 * Summary.tsx
 * Shown after all flow steps are answered.
 * Displays collected answers and a confirmation prompt
 * before handing off to the scaffolding engine.
 */

import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import { Answers } from "../flow-runner.js";
import { colors, sym } from "../theme.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SummaryProps {
  answers: Answers;
  onConfirm: () => void;
  onBack: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatValue(value: string | string[] | boolean): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "none";
  if (typeof value === "boolean") return value ? "yes" : "no";
  return value || "—";
}

// Labels for display — map answer keys to readable labels
const LABELS: Record<string, string> = {
  projectName: "project name",
  githubRepo: "github repo",
  language: "language",
  projectType: "project type",
  deployModel: "deploy model",
  archPattern: "architecture",
  fileStructureVariant: "file structure",
  framework: "http framework",
  runtime: "runtime",
  packageManager: "package manager",
  database: "database",
  orm: "orm",
  apiStyle: "api style",
  auth: "auth",
  validation: "validation",
  logging: "logging",
  tooling: "tooling",
  envStrategy: "env strategy",
  envFiles: "env files",
  monorepo: "monorepo",
  containerOrchestration: "containers",
  licenseType: "license",
};

// ─── Components ───────────────────────────────────────────────────────────────

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string | string[] | boolean;
}) {
  const formatted = formatValue(value);
  const isEmpty = !formatted || formatted === "—";

  return (
    <Box>
      <Text color={colors.ash}>{label.padEnd(22)}</Text>
      <Text color={isEmpty ? colors.dust : colors.bone}>{formatted}</Text>
    </Box>
  );
}

function Divider({ width = 52 }: { width?: number }) {
  return <Text color={colors.sediment}>{sym.h.repeat(width)}</Text>;
}

// ─── Main Summary ─────────────────────────────────────────────────────────────

export function Summary({ answers, onConfirm, onBack }: SummaryProps) {
  const [confirmed, setConfirmed] = useState<boolean | null>(null);

  useInput((input, key) => {
    if (key.return || input === "y" || input === "Y") {
      setConfirmed(true);
      onConfirm();
    }
    if (input === "n" || input === "N" || key.escape) {
      setConfirmed(false);
      onBack();
    }
  });

  const name = (answers.projectName as string) || "project";

  // Only show keys that have answers
  const rows = Object.entries(LABELS).filter(
    ([key]) =>
      answers[key] !== undefined && answers[key] !== "" && answers[key] !== null
  );

  return (
    <Box
      flexDirection="column"
      paddingLeft={1}
      paddingTop={1}
      paddingBottom={1}
    >
      {/* Header */}
      <Box marginBottom={1}>
        <Text color={colors.amber} bold>
          {sym.info} ready to scaffold
        </Text>
      </Box>

      {/* Project name hero */}
      <Box marginLeft={2} marginBottom={1}>
        <Text color={colors.bone} bold>
          {name}
        </Text>
        <Text color={colors.dust}> · </Text>
        <Text color={colors.amberDim}>{String(answers.projectType ?? "")}</Text>
        <Text color={colors.dust}> · </Text>
        <Text color={colors.amberDim}>{String(answers.language ?? "")}</Text>
      </Box>

      <Box marginLeft={2} marginBottom={1}>
        <Divider />
      </Box>

      {/* Answers table */}
      <Box flexDirection="column" marginLeft={2} marginBottom={1}>
        {rows.map(([key, label]) => (
          <SummaryRow key={key} label={label} value={answers[key]} />
        ))}
      </Box>

      <Box marginLeft={2} marginBottom={1}>
        <Divider />
      </Box>

      {/* Confirm prompt */}
      <Box marginLeft={2} flexDirection="column">
        <Box>
          <Text color={colors.amber}>{sym.active} </Text>
          <Text color={colors.bone}>scaffold this project?</Text>
        </Box>
        <Box marginTop={1} gap={4}>
          <Text color={colors.lichen}>Y yes, scaffold</Text>
          <Text color={colors.ash}>N go back</Text>
        </Box>
      </Box>
    </Box>
  );
}
