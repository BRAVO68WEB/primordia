/**
 * FlowStep.tsx
 * Renders a single prompt step from the flow definition.
 * Handles text, single-select, multi-select, and confirm types.
 *
 * Usage:
 *   <FlowStep step={step} stepIndex={2} totalSteps={14} onSubmit={handleAnswer} />
 */

import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";
import { FlowStep as FlowStepDef } from "../flow-runner.js";
import { colors, sym, c } from "../theme.js";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FlowStepProps {
  step: FlowStepDef;
  stepIndex: number;
  totalSteps: number;
  onSubmit: (value: string | string[] | boolean) => void;
  onBack?: () => void;
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({
  current,
  total,
  width = 36,
}: {
  current: number;
  total: number;
  width?: number;
}) {
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  return (
    <Box>
      <Text color={colors.amber}>{sym.filledVertical.repeat(filled)}</Text>
      <Text color={colors.sediment}>{sym.emptyVertical.repeat(empty)}</Text>
      <Text color={colors.ash}>
        {" "}
        {current}/{total}
      </Text>
    </Box>
  );
}

// ─── Step header ──────────────────────────────────────────────────────────────

function StepHeader({
  step,
  stepIndex,
  totalSteps,
}: Pick<FlowStepProps, "step" | "stepIndex" | "totalSteps">) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box marginBottom={1} gap={2}>
        <ProgressBar current={stepIndex} total={totalSteps} />
      </Box>
      <Box>
        <Text color={colors.amber} bold>
          {sym.active}{" "}
        </Text>
        <Text color={colors.bone} bold>
          {step.label}
        </Text>
        {step.optional && <Text color={colors.dust}> (optional)</Text>}
      </Box>
      {step.hint && (
        <Box marginLeft={2}>
          <Text color={colors.dust}>{step.hint}</Text>
        </Box>
      )}
    </Box>
  );
}

// ─── Text input ───────────────────────────────────────────────────────────────

function TextStep({
  step,
  onSubmit,
}: {
  step: FlowStepDef;
  onSubmit: (v: string) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (val: string) => {
    const trimmed = val.trim();

    if (!step.optional && !trimmed) {
      setError("This field is required");
      return;
    }

    if (step.validate?.pattern) {
      const re = new RegExp(step.validate.pattern);
      if (!re.test(trimmed)) {
        setError(step.validate.message ?? "Invalid input");
        return;
      }
    }

    setError(null);
    onSubmit(trimmed);
  };

  return (
    <Box flexDirection="column">
      <Box marginLeft={2} gap={1}>
        <Text color={colors.ash}>{sym.arrow} </Text>
        <TextInput
          value={value}
          onChange={setValue}
          onSubmit={handleSubmit}
          placeholder={step.placeholder ?? ""}
        />
      </Box>
      {error && (
        <Box marginLeft={2} marginTop={1}>
          <Text color={colors.ember}>
            {sym.error} {error}
          </Text>
        </Box>
      )}
      <Box marginLeft={2} marginTop={1}>
        <Text color={colors.dust}>enter to confirm · ctrl+c to exit</Text>
      </Box>
    </Box>
  );
}

// ─── Single select ────────────────────────────────────────────────────────────

function SingleSelect({
  step,
  onSubmit,
}: {
  step: FlowStepDef;
  onSubmit: (v: string) => void;
}) {
  const options = step.options ?? [];
  const defaultIdx = options.findIndex((o) => o.default) ?? 0;
  const [cursor, setCursor] = useState(Math.max(0, defaultIdx));

  useInput((_, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    if (key.downArrow) setCursor((c) => Math.min(options.length - 1, c + 1));
    if (key.return) onSubmit(options[cursor].value);
  });

  return (
    <Box flexDirection="column">
      {options.map((opt, i) => {
        const isActive = i === cursor;
        return (
          <Box key={opt.value} marginLeft={2}>
            <Text color={isActive ? colors.amber : colors.sediment}>
              {isActive ? sym.selectedCircle : sym.unselectedCircle}{" "}
            </Text>
            <Text color={isActive ? colors.bone : colors.ash} bold={isActive}>
              {opt.label}
            </Text>
            {opt.description && (
              <Text color={colors.dust}>
                {"  "}
                {opt.description}
              </Text>
            )}
          </Box>
        );
      })}
      <Box marginLeft={2} marginTop={1}>
        <Text color={colors.dust}>
          ↑↓ navigate · enter to select · ctrl+c to exit
        </Text>
      </Box>
    </Box>
  );
}

// ─── Multi select ─────────────────────────────────────────────────────────────

function MultiSelect({
  step,
  onSubmit,
}: {
  step: FlowStepDef;
  onSubmit: (v: string[]) => void;
}) {
  const options = step.options ?? [];
  const [cursor, setCursor] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    if (key.downArrow) setCursor((c) => Math.min(options.length - 1, c + 1));

    if (input === " ") {
      setSelected((prev) => {
        const next = new Set(prev);
        const v = options[cursor].value;
        if (next.has(v)) next.delete(v);
        else next.add(v);
        return next;
      });
    }

    if (key.return) {
      if (!step.optional && selected.size === 0) return;
      onSubmit([...selected]);
    }
  });

  return (
    <Box flexDirection="column">
      {options.map((opt, i) => {
        const isActive = i === cursor;
        const isSelected = selected.has(opt.value);
        return (
          <Box key={opt.value} marginLeft={2}>
            <Text
              color={
                isSelected
                  ? colors.lichen
                  : isActive
                  ? colors.amber
                  : colors.sediment
              }
            >
              {isSelected
                ? sym.selectedSquare
                : isActive
                ? sym.unselectedSquare
                : sym.unselectedSquare}{" "}
            </Text>
            <Text
              color={
                isSelected ? colors.bone : isActive ? colors.bone : colors.ash
              }
              bold={isSelected || isActive}
            >
              {opt.label}
            </Text>
            {opt.description && (
              <Text color={colors.dust}>
                {"  "}
                {opt.description}
              </Text>
            )}
          </Box>
        );
      })}
      <Box marginLeft={2} marginTop={1}>
        <Text color={colors.dust}>
          ↑↓ navigate · space to toggle · enter to confirm
        </Text>
      </Box>
    </Box>
  );
}

// ─── Confirm ──────────────────────────────────────────────────────────────────

function ConfirmStep({
  step,
  onSubmit,
}: {
  step: FlowStepDef;
  onSubmit: (v: boolean) => void;
}) {
  const [value, setValue] = useState(true);

  useInput((input, key) => {
    if (key.leftArrow || input === "y" || input === "Y") setValue(true);
    if (key.rightArrow || input === "n" || input === "N") setValue(false);
    if (key.return) onSubmit(value);
  });

  return (
    <Box flexDirection="column">
      <Box marginLeft={2} gap={2}>
        <Box gap={1}>
          <Text color={value ? colors.amber : colors.sediment}>
            {value ? "●" : "○"}
          </Text>
          <Text color={value ? colors.bone : colors.ash} bold={value}>
            Yes
          </Text>
        </Box>
        <Box gap={1}>
          <Text color={!value ? colors.amber : colors.sediment}>
            {!value ? "●" : "○"}
          </Text>
          <Text color={!value ? colors.bone : colors.ash} bold={!value}>
            No
          </Text>
        </Box>
      </Box>
      <Box marginLeft={2} marginTop={1}>
        <Text color={colors.dust}>←→ or y/n · enter to confirm</Text>
      </Box>
    </Box>
  );
}

// ─── Main FlowStep ────────────────────────────────────────────────────────────

export function FlowStep({
  step,
  stepIndex,
  totalSteps,
  onSubmit,
  onBack,
}: FlowStepProps) {
  useInput((input, key) => {
    if (key.escape && onBack) onBack();
  });

  const renderInput = () => {
    switch (step.type) {
      case "text":
        return <TextStep step={step} onSubmit={onSubmit} />;
      case "single":
        return <SingleSelect step={step} onSubmit={onSubmit} />;
      case "multi":
        return <MultiSelect step={step} onSubmit={onSubmit} />;
      case "confirm":
        return <ConfirmStep step={step} onSubmit={onSubmit} />;
      default:
        return null;
    }
  };

  return (
    <Box flexDirection="column" paddingLeft={1} paddingTop={1}>
      <StepHeader step={step} stepIndex={stepIndex} totalSteps={totalSteps} />
      {renderInput()}
      {onBack && (
        <Box marginLeft={2} marginTop={1}>
          <Text color={colors.dust}>esc to go back</Text>
        </Box>
      )}
    </Box>
  );
}
