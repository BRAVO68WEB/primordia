#!/usr/bin/env node
/**
 * ink-index.tsx
 * Entry point for the Ink-based Primordia UI.
 * Replaces the @clack/prompts-based index.ts.
 *
 * Usage:
 *   pnpm dev
 *   pnpm dev --flow ./custom-flow.json
 *   pnpm dev --output ./projects
 */

import { render } from "ink";
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { App } from "./App.js";
import { FlowDefinition } from "./flow-runner.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const { values: flags } = parseArgs({
  args: process.argv.slice(2),
  options: {
    flow: { type: "string", default: join(__dirname, "..", "flow.json") },
    output: { type: "string", default: "." },
    version: { type: "string", default: "1.0.0" },
  },
  strict: false,
});

const flow = JSON.parse(
  readFileSync(resolve(flags.flow as string), "utf-8")
) as FlowDefinition;

const { waitUntilExit } = render(
  <App
    flow={flow}
    version={flags.version as string}
    outputDir={flags.output as string}
  />,
  { exitOnCtrlC: true }
);

waitUntilExit();
