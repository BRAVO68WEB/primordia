/**
 * ScaffoldProgress.tsx
 * Shown while the scaffolding engine writes files.
 * Streams task updates as they complete.
 */

import React, { useEffect, useState } from "react";
import { Box, Text } from "ink";
import { colors, sym } from "../theme.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Task {
  id: string;
  label: string;
  status: "pending" | "running" | "done" | "error";
  detail?: string;
}

interface ScaffoldProgressProps {
  tasks: Task[];
  projectName: string;
  onComplete?: () => void;
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function SpinnerIcon() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setFrame((f) => (f + 1) % sym.spinner.length),
      80
    );
    return () => clearInterval(id);
  }, []);
  return <Text color={colors.amber}>{sym.spinner[frame]}</Text>;
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({ task }: { task: Task }) {
  const icon = () => {
    switch (task.status) {
      case "done":
        return <Text color={colors.lichen}>{sym.done}</Text>;
      case "error":
        return <Text color={colors.ember}>{sym.error}</Text>;
      case "running":
        return <SpinnerIcon />;
      case "pending":
        return <Text color={colors.sediment}>{sym.dot}</Text>;
    }
  };

  const labelColor =
    task.status === "done"
      ? colors.ash
      : task.status === "running"
      ? colors.bone
      : task.status === "error"
      ? colors.ember
      : colors.dust;

  return (
    <Box>
      <Box width={3}>{icon()}</Box>
      <Text color={labelColor}>{task.label}</Text>
      {task.detail && (
        <Text color={colors.dust}>
          {"  "}
          {task.detail}
        </Text>
      )}
    </Box>
  );
}

// ─── Done banner ──────────────────────────────────────────────────────────────

function DoneBanner({ projectName }: { projectName: string }) {
  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={colors.sediment}>{sym.h.repeat(52)}</Text>
      <Box marginTop={1} gap={1}>
        <Text color={colors.lichen} bold>
          {sym.done}
        </Text>
        <Text color={colors.bone} bold>
          {projectName}
        </Text>
        <Text color={colors.ash}>scaffolded successfully</Text>
      </Box>
      <Box marginTop={1} flexDirection="column" marginLeft={2}>
        <Box gap={1}>
          <Text color={colors.dust}>$</Text>
          <Text color={colors.slate}>cd {projectName}</Text>
        </Box>
        <Box gap={1}>
          <Text color={colors.dust}>$</Text>
          <Text color={colors.slate}>pnpm install</Text>
        </Box>
        <Box gap={1}>
          <Text color={colors.dust}>$</Text>
          <Text color={colors.slate}>pnpm dev</Text>
        </Box>
      </Box>
    </Box>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function ScaffoldProgress({
  tasks,
  projectName,
  onComplete,
}: ScaffoldProgressProps) {
  const allDone = tasks.every(
    (t) => t.status === "done" || t.status === "error"
  );
  const hasError = tasks.some((t) => t.status === "error");

  useEffect(() => {
    if (allDone && !hasError && onComplete) {
      const t = setTimeout(onComplete, 600);
      return () => clearTimeout(t);
    }
  }, [allDone, hasError, onComplete]);

  return (
    <Box
      flexDirection="column"
      paddingLeft={1}
      paddingTop={1}
      paddingBottom={1}
    >
      <Box marginBottom={1}>
        <Text color={colors.amber} bold>
          {sym.info} scaffolding{" "}
        </Text>
        <Text color={colors.bone} bold>
          {projectName}
        </Text>
      </Box>

      <Box flexDirection="column" marginLeft={2} gap={0}>
        {tasks.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}
      </Box>

      {allDone && !hasError && <DoneBanner projectName={projectName} />}

      {hasError && (
        <Box marginTop={1} marginLeft={2}>
          <Text color={colors.ember}>
            {sym.error} some tasks failed — check output above
          </Text>
        </Box>
      )}
    </Box>
  );
}
