/**
 * App.tsx
 * Root Ink component. Manages screen transitions:
 *   splash → flow → summary → scaffolding → done
 */

import React, { useCallback, useState } from "react";
import { Box, useApp } from "ink";
import { Splash } from "./components/Splash.js";
import { FlowStep } from "./components/FlowStep.js";
import { Summary } from "./components/Summary.js";
import { ScaffoldProgress, Task } from "./components/ScaffoldProgress.js";
import {
  FlowDefinition,
  Answers,
  RequirementDefinition,
} from "./flow-runner.js";
import { generateFileTree } from "./file-tree-generator.js";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { pick } from "./utils/helper.js";

function runCommand(
  cmd: string,
  args: string[],
  cwd: string,
  safe = false
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { cwd, stdio: "inherit" });

    proc.on("close", (code) => {
      if (code === 0) resolve(true);
      else if (safe) resolve(false);
      else reject(new Error(`${cmd} failed with code ${code}`));
    });
  });
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Screen = "splash" | "flow" | "summary" | "scaffolding" | "done";

interface AppProps {
  flow: FlowDefinition;
  version?: string;
  outputDir?: string;
}

// ─── Condition evaluator (mirrors flow-runner logic) ──────────────────────────

function conditionMet(
  condition: FlowDefinition["steps"][0]["condition"],
  answers: Answers
): boolean {
  if (!condition) return true;
  const actual = answers[condition.key];
  switch (condition.operator) {
    case "eq":
      return actual === condition.value;
    case "not-eq":
      return actual !== condition.value;
    case "in":
      return (
        Array.isArray(condition.value) &&
        condition.value.includes(actual as string)
      );
    case "not-in":
      return (
        Array.isArray(condition.value) &&
        !condition.value.includes(actual as string)
      );
    case "contains":
      return (
        Array.isArray(actual) && actual.includes(condition.value as string)
      );
    case "not-contains":
      return (
        !Array.isArray(actual) || !actual.includes(condition.value as string)
      );
    default:
      return true;
  }
}

async function processRequirements(requirements: RequirementDefinition[]) {
  const processed: Record<
    string,
    Pick<RequirementDefinition, "message" | "hint"> | null
  > = {};

  const cwd = process.cwd();
  for (const req of requirements) {
    const [cmd, ...args] = req.validator.split(" ").filter(Boolean);
    processed[req.id] = (await runCommand(cmd, args, cwd, true))
      ? pick(req, ["message", "hint"])
      : null;
  }

  return processed;
}

// ─── App ─────────────────────────────────────────────────────────────────────

export function App({ flow, version = "1.0.0", outputDir = "." }: AppProps) {
  const { exit } = useApp();
  const [screen, setScreen] = useState<Screen>("splash");
  const [answers, setAnswers] = useState<Answers>({});
  const [stepIdx, setStepIdx] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [requirements, setRequirements] = useState<
    Awaited<ReturnType<typeof processRequirements>>
  >({});

  // Compute which steps are currently visible given answers so far
  const visibleSteps = flow.steps.filter((s) =>
    conditionMet(s.condition, answers)
  );
  const currentStep = visibleSteps[stepIdx];
  const totalSteps = visibleSteps.length;

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleSplashDone = useCallback(() => setScreen("flow"), []);

  const handleStepSubmit = useCallback(
    (value: string | string[] | boolean) => {
      if (!currentStep) return;

      const updated = { ...answers, [currentStep.id]: value };
      setAnswers(updated);
      setHistory((h) => [...h, stepIdx]);

      // Find next visible step
      const nextVisible = flow.steps
        .filter((s) => conditionMet(s.condition, updated))
        .findIndex((_, i) => i > stepIdx);

      const nextIdx = stepIdx + 1;
      const nextStep = flow.steps.filter((s) =>
        conditionMet(s.condition, updated)
      )[nextIdx];

      if (nextStep) {
        setStepIdx(nextIdx);
      } else {
        setScreen("summary");
      }
    },
    [currentStep, answers, stepIdx, flow.steps]
  );

  const handleBack = useCallback(() => {
    const prev = history[history.length - 1];
    if (prev === undefined) return;
    setHistory((h) => h.slice(0, -1));
    setStepIdx(prev);
  }, [history]);

  const handleSummaryBack = useCallback(() => {
    setScreen("flow");
    // Go to last step
    setStepIdx(Math.max(0, visibleSteps.length - 1));
  }, [visibleSteps.length]);

  const handleConfirm = useCallback(async () => {
    setScreen("scaffolding");
    writeFileSync("primordia.config", JSON.stringify(answers, null, 2));

    const name = answers.projectName as string;
    const root = resolve(outputDir, name);
    const tooling = (answers.tooling as string[]) ?? [];

    // Build task list
    const taskList: Task[] = (
      [
        {
          id: "dirs",
          label: "creating directory structure",
          status: "pending",
        },
        { id: "tree", label: "generating file tree", status: "pending" },
        { id: "pkg", label: "writing package.json", status: "pending" },
        { id: "tsconfig", label: "writing tsconfig.json", status: "pending" },
        { id: "docker", label: "writing Dockerfile", status: "pending" },
        { id: "ci", label: "writing GitHub Actions CI", status: "pending" },
        { id: "env", label: "creating .env files", status: "pending" },
        { id: "git", label: "initialising git", status: "pending" },
      ] as const
    ).filter((t) => {
      if (t.id === "tsconfig" && answers.language !== "typescript")
        return false;
      if (t.id === "docker" && !tooling.includes("docker")) return false;
      if (t.id === "ci" && !tooling.includes("github-actions")) return false;
      return true;
    });

    setTasks(taskList);

    // Utility: update a single task
    const update = (id: string, patch: Partial<Task>) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
      );
    };

    const run = async (id: string, fn: () => void) => {
      update(id, { status: "running" });
      await new Promise((r) => setTimeout(r, 120)); // small visual delay
      try {
        fn();
        update(id, { status: "done" });
      } catch (e: any) {
        update(id, { status: "error", detail: e?.message });
      }
    };

    await run("dirs", () => mkdirSync(root, { recursive: true }));

    const tree = generateFileTree(answers);
    await run("tree", () => {
      for (const [path, content] of Object.entries(tree)) {
        const abs = join(root, path);
        const dir = abs.substring(0, abs.lastIndexOf("/"));
        mkdirSync(dir, { recursive: true });
        writeFileSync(abs, content, "utf-8");
      }
    });

    await run("pkg", () => {
      writeFileSync(
        join(root, "package.json"),
        JSON.stringify(
          { name, version: "0.1.0", private: true, type: "module" },
          null,
          2
        )
      );
    });

    if (answers.language === "typescript") {
      await run("tsconfig", () => {
        writeFileSync(
          join(root, "tsconfig.json"),
          JSON.stringify(
            {
              compilerOptions: {
                target: "ES2022",
                module: "NodeNext",
                moduleResolution: "NodeNext",
                strict: true,
                outDir: "./dist",
                rootDir: "./src",
              },
            },
            null,
            2
          )
        );
      });
    }

    if (tooling.includes("docker")) {
      await run("docker", () => {
        writeFileSync(
          join(root, "Dockerfile"),
          `FROM node:20-alpine\nWORKDIR /app\nCOPY . .\nRUN npm ci\nCMD ["node", "dist/index.js"]\n`
        );
      });
    }

    if (tooling.includes("github-actions")) {
      await run("ci", () => {
        mkdirSync(join(root, ".github/workflows"), { recursive: true });
        writeFileSync(
          join(root, ".github/workflows/ci.yml"),
          `name: CI\non: [push, pull_request]\njobs:\n  ci:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 20\n      - run: npm ci\n      - run: npm run typecheck\n      - run: npm test\n`
        );
      });
    }

    const envFiles = (answers.envFiles as string[]) ?? ["local"];
    await run("env", () => {
      for (const env of envFiles) {
        const fname = env === "local" ? ".env.local" : `.env.${env}`;
        writeFileSync(
          join(root, fname),
          `# ${fname}\nPORT=3000\nNODE_ENV=${env}\n`
        );
      }
      writeFileSync(
        join(root, ".gitignore"),
        `node_modules/\ndist/\n.env*\n!.env.example\n`
      );
    });

    await run("git", async () => {
      await runCommand("git", ["init"], root);

      if (answers.githubRepo && typeof answers.githubRepo === "string") {
        await runCommand(
          "git",
          ["remote", "add", "origin", answers.githubRepo],
          root
        );
      }
    });

    setScreen("done");
  }, [answers, outputDir]);

  const preloader = useCallback(async () => {
    const processed = await processRequirements(flow.requirements);
    setRequirements(processed);
  }, [flow.requirements]);

  return (
    <Box flexDirection="column">
      {screen === "splash" && (
        <Splash
          version={version}
          preloader={preloader}
          onDone={handleSplashDone}
        />
      )}

      {screen === "flow" && currentStep && (
        <FlowStep
          step={currentStep}
          stepIndex={stepIdx + 1}
          totalSteps={totalSteps}
          onSubmit={handleStepSubmit}
          onBack={stepIdx > 0 ? handleBack : undefined}
        />
      )}

      {screen === "summary" && (
        <Summary
          answers={answers}
          onConfirm={handleConfirm}
          onBack={handleSummaryBack}
        />
      )}

      {(screen === "scaffolding" || screen === "done") && (
        <ScaffoldProgress
          tasks={tasks}
          projectName={answers.projectName as string}
          onComplete={() => setTimeout(exit, 800)}
        />
      )}
    </Box>
  );
}
