/**
 * flow-runner.ts
 * Reads flow.json and drives an interactive CLI prompt session.
 * Works with any flow JSON that conforms to the schema.
 *
 * Dependencies: @clack/prompts   (pnpm add @clack/prompts)
 */

import * as p from "@clack/prompts";
import { readFileSync } from "fs";
import { resolve } from "path";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ConditionOperator =
  | "eq"
  | "not-eq"
  | "in"
  | "not-in"
  | "contains"
  | "not-contains";

export interface Condition {
  key: string;
  operator: ConditionOperator;
  value: string | string[];
}

export interface StepOption {
  value: string;
  label: string;
  description?: string;
  default?: boolean;
  deps?: string[];
  devDeps?: string[];
  peerDeps?: string[];
  requires?: string[];
}

export interface Validation {
  pattern?: string;
  message?: string;
  min?: number;
  max?: number;
}

export type StepType = "text" | "single" | "multi" | "confirm";

export interface FlowStep {
  id: string;
  type: StepType;
  label: string;
  hint?: string;
  placeholder?: string;
  optional?: boolean;
  validate?: Validation;
  transform?: "kebab-case" | "snake_case" | "camelCase" | "PascalCase";
  condition?: Condition;
  options?: StepOption[];
}

export interface RequirementDefinition {
  id: string;
  message: string;
  validator: string;
  hint?: string;
}

export interface FlowDefinition {
  version: string;
  meta: { name: string; description?: string };
  steps: FlowStep[];
  requirements: RequirementDefinition[];
}

export type Answers = Record<string, string | string[] | boolean>;

// ─── Condition Evaluator ──────────────────────────────────────────────────────

function evaluateCondition(
  condition: Condition | undefined,
  answers: Answers
): boolean {
  if (!condition) return true;

  const actual = answers[condition.key];
  const expected = condition.value;

  switch (condition.operator) {
    case "eq":
      return actual === expected;
    case "not-eq":
      return actual !== expected;
    case "in":
      return Array.isArray(expected) && expected.includes(actual as string);
    case "not-in":
      return Array.isArray(expected) && !expected.includes(actual as string);
    case "contains":
      return (
        Array.isArray(actual) &&
        (Array.isArray(expected)
          ? expected.some((v) => actual.includes(v))
          : actual.includes(expected))
      );
    case "not-contains":
      return (
        !Array.isArray(actual) ||
        (Array.isArray(expected)
          ? !expected.some((v) => actual.includes(v))
          : !actual.includes(expected))
      );
    default:
      return true;
  }
}

// ─── Transforms ───────────────────────────────────────────────────────────────

function applyTransform(
  value: string,
  transform?: FlowStep["transform"]
): string {
  if (!transform) return value;
  switch (transform) {
    case "kebab-case":
      return value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-_]/g, "");
    case "snake_case":
      return value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_]/g, "");
    case "camelCase":
      return value
        .trim()
        .replace(/[-_\s]+(.)/g, (_, c) => c.toUpperCase())
        .replace(/^./, (c) => c.toLowerCase());
    case "PascalCase":
      return value
        .trim()
        .replace(/[-_\s]+(.)/g, (_, c) => c.toUpperCase())
        .replace(/^./, (c) => c.toUpperCase());
    default:
      return value;
  }
}

// ─── Validator ────────────────────────────────────────────────────────────────

function buildValidator(
  step: FlowStep
): (val: string | undefined) => string | undefined {
  return (val: string | undefined) => {
    if (!val || !step.validate) return undefined;
    if (!step.optional && !val.trim()) return "This field is required";

    if (step.validate?.pattern) {
      const re = new RegExp(step.validate.pattern);
      if (!re.test(val)) return step.validate.message ?? "Invalid input";
    }

    if (step.validate?.min !== undefined && val.length < step.validate.min) {
      return `Minimum length is ${step.validate.min}`;
    }

    if (step.validate?.max !== undefined && val.length > step.validate.max) {
      return `Maximum length is ${step.validate.max}`;
    }

    return undefined;
  };
}

// ─── Single Step Runner ───────────────────────────────────────────────────────

async function runStep(
  step: FlowStep,
  answers: Answers
): Promise<string | string[] | boolean | symbol> {
  const message = step.label;
  const hint = step.hint;

  switch (step.type) {
    case "text": {
      const result = await p.text({
        message,
        placeholder: step.placeholder,
        validate: buildValidator(step),
      });

      if (p.isCancel(result)) return result;
      return applyTransform(result as string, step.transform);
    }

    case "single": {
      const options = (step.options ?? []).map((o) => ({
        value: o.value,
        label: o.label,
        hint: o.description,
      }));
      const defaultOption = step.options?.find((o) => o.default)?.value;

      const result = await p.select({
        message,
        options,
        initialValue: (answers[step.id] as string) ?? defaultOption,
      });

      return result;
    }

    case "multi": {
      const options = (step.options ?? []).map((o) => ({
        value: o.value,
        label: o.label,
        hint: o.description,
      }));
      const prev = answers[step.id] as string[] | undefined;

      const result = await p.multiselect({
        message,
        options,
        initialValues: prev ?? [],
        required: !step.optional,
      });

      return result;
    }

    case "confirm": {
      const result = await p.confirm({ message });
      return result;
    }

    default:
      throw new Error(`Unknown step type: ${step.type}`);
  }
}

// ─── Flow Runner ─────────────────────────────────────────────────────────────

export async function runFlow(flow: FlowDefinition): Promise<Answers | null> {
  p.intro(`  ${flow.meta.name}  `);

  const answers: Answers = {};
  const visibleSteps: FlowStep[] = [];

  // We run steps sequentially, re-evaluating visibility as answers accumulate
  for (const step of flow.steps) {
    if (!evaluateCondition(step.condition, answers)) continue;

    visibleSteps.push(step);

    const result = await runStep(step, answers);

    if (p.isCancel(result)) {
      p.cancel("Scaffolding cancelled.");
      return null;
    }

    answers[step.id] = result as string | string[] | boolean;
  }

  return answers;
}

// ─── Load & Run ───────────────────────────────────────────────────────────────

export function loadFlow(flowPath: string): FlowDefinition {
  const raw = readFileSync(resolve(flowPath), "utf-8");
  return JSON.parse(raw) as FlowDefinition;
}

export async function runFlowFromFile(
  flowPath: string
): Promise<Answers | null> {
  const flow = loadFlow(flowPath);
  return runFlow(flow);
}
