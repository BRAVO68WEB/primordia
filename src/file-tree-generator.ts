/**
 * file-tree-generator.ts
 * Maps scaffolder answers to an actual file tree (path → content).
 * Each architecture pattern and framework gets its own template.
 */

import { Answers } from "./flow-runner.js";

type FileTree = Record<string, string>;

// ─── Architecture templates ───────────────────────────────────────────────────

const ARCH_TREES: Record<string, (answers: Answers) => FileTree> = {
  mvc: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/app.ts": appSetup(a),
    "src/controllers/.gitkeep": "",
    "src/models/.gitkeep": "",
    "src/views/.gitkeep": "",
    "src/routes/index.ts": routesIndex(a),
    "src/middlewares/.gitkeep": "",
    "src/config/env.ts": envConfig(a),
    "src/types/index.ts": "export {};\n",
    "src/utils/logger.ts": loggerUtil(a),
  }),

  layered: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/app.ts": appSetup(a),
    "src/controllers/.gitkeep": "",
    "src/services/.gitkeep": "",
    "src/repositories/.gitkeep": "",
    "src/routes/index.ts": routesIndex(a),
    "src/middlewares/.gitkeep": "",
    "src/config/env.ts": envConfig(a),
    "src/types/index.ts": "export {};\n",
    "src/utils/logger.ts": loggerUtil(a),
  }),

  ddd: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/app.ts": appSetup(a),
    "src/domain/entities/.gitkeep": "",
    "src/domain/value-objects/.gitkeep": "",
    "src/domain/repositories/.gitkeep": "",
    "src/domain/events/.gitkeep": "",
    "src/application/use-cases/.gitkeep": "",
    "src/application/dtos/.gitkeep": "",
    "src/infrastructure/persistence/.gitkeep": "",
    "src/infrastructure/http/routes/index.ts": routesIndex(a),
    "src/infrastructure/http/middlewares/.gitkeep": "",
    "src/shared/config/env.ts": envConfig(a),
    "src/shared/utils/logger.ts": loggerUtil(a),
    "src/shared/types/index.ts": "export {};\n",
  }),

  clean: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/app.ts": appSetup(a),
    "src/core/entities/.gitkeep": "",
    "src/core/use-cases/.gitkeep": "",
    "src/core/interfaces/.gitkeep": "",
    "src/adapters/controllers/.gitkeep": "",
    "src/adapters/gateways/.gitkeep": "",
    "src/adapters/presenters/.gitkeep": "",
    "src/frameworks/web/routes/index.ts": routesIndex(a),
    "src/frameworks/web/middlewares/.gitkeep": "",
    "src/frameworks/db/.gitkeep": "",
    "src/config/env.ts": envConfig(a),
    "src/utils/logger.ts": loggerUtil(a),
  }),

  hexagonal: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/app.ts": appSetup(a),
    "src/core/domain/.gitkeep": "",
    "src/core/ports/inbound/.gitkeep": "",
    "src/core/ports/outbound/.gitkeep": "",
    "src/adapters/primary/http/routes/index.ts": routesIndex(a),
    "src/adapters/primary/http/middlewares/.gitkeep": "",
    "src/adapters/secondary/persistence/.gitkeep": "",
    "src/adapters/secondary/messaging/.gitkeep": "",
    "src/config/env.ts": envConfig(a),
    "src/utils/logger.ts": loggerUtil(a),
    "src/shared/types/index.ts": "export {};\n",
  }),

  flat: (a) => ({
    "src/index.ts": entryPoint(a),
    "src/routes.ts": routesIndex(a),
    "src/config.ts": envConfig(a),
    "src/logger.ts": loggerUtil(a),
    "src/types.ts": "export {};\n",
  }),
};

// ─── Content templates ────────────────────────────────────────────────────────

function entryPoint(a: Answers): string {
  const fw = a.framework as string;
  const port = "process.env.PORT ?? 3000";

  if (fw === "hono") {
    return `import { serve } from '@hono/node-server'
import { app } from './app'

const port = Number(${port})

serve({ fetch: app.fetch, port }, () => {
  console.log(\`Server running on http://localhost:\${port}\`)
})
`;
  }

  if (fw === "express") {
    return `import app from './app'

const port = Number(${port})

app.listen(port, () => {
  console.log(\`Server running on http://localhost:\${port}\`)
})
`;
  }

  if (fw === "fastify") {
    return `import { buildApp } from './app'

async function main() {
  const app = await buildApp()
  await app.listen({ port: Number(${port}), host: '0.0.0.0' })
  console.log(\`Server running on http://localhost:\${${port}}\`)
}

main()
`;
  }

  return `// Entry point — wire your server here
const port = Number(${port})
console.log(\`Starting on port \${port}\`)
`;
}

function appSetup(a: Answers): string {
  const fw = a.framework as string;

  if (fw === "hono") {
    return `import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { cors } from 'hono/cors'
import { routes } from './routes/index'

export const app = new Hono()

app.use('*', logger())
app.use('/api/*', cors())

app.route('/api', routes)

app.get('/health', (c) => c.json({ status: 'ok' }))
`;
  }

  if (fw === "express") {
    return `import express from 'express'
import { router } from './routes/index'

const app = express()

app.use(express.json())
app.use('/api', router)
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

export default app
`;
  }

  if (fw === "fastify") {
    return `import Fastify from 'fastify'
import { routes } from './routes/index'

export async function buildApp() {
  const app = Fastify({ logger: true })

  await app.register(routes, { prefix: '/api' })
  app.get('/health', async () => ({ status: 'ok' }))

  return app
}
`;
  }

  return `// App setup\n`;
}

function routesIndex(a: Answers): string {
  const fw = a.framework as string;

  if (fw === "hono") {
    return `import { Hono } from 'hono'

export const routes = new Hono()

routes.get('/', (c) => c.json({ message: 'Hello World' }))
`;
  }

  if (fw === "express") {
    return `import { Router } from 'express'

export const router = Router()

router.get('/', (_req, res) => res.json({ message: 'Hello World' }))
`;
  }

  if (fw === "fastify") {
    return `import { FastifyPluginAsync } from 'fastify'

export const routes: FastifyPluginAsync = async (app) => {
  app.get('/', async () => ({ message: 'Hello World' }))
}
`;
  }

  return `// Routes\n`;
}

function envConfig(a: Answers): string {
  const strategy = a.envStrategy as string;

  if (strategy === "t3-env") {
    return `import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().default(3000),
    DATABASE_URL: z.string().url().optional(),
  },
  runtimeEnv: process.env,
})
`;
  }

  if (strategy === "envalid") {
    return `import { cleanEnv, str, num, makeValidator } from 'envalid'

export const env = cleanEnv(process.env, {
  NODE_ENV: str({ choices: ['development', 'test', 'staging', 'production'], default: 'development' }),
  PORT: num({ default: 3000 }),
  DATABASE_URL: str({ default: '' }),
})
`;
  }

  return `// Environment config
export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 3000),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
}
`;
}

function loggerUtil(a: Answers): string {
  const log = a.logging as string;

  if (log === "pino") {
    return `import pino from 'pino'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
})
`;
  }

  if (log === "winston") {
    return `import winston from 'winston'

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()],
})
`;
  }

  return `export const logger = {
  info: (...args: unknown[]) => console.log('[INFO]', ...args),
  error: (...args: unknown[]) => console.error('[ERROR]', ...args),
  warn: (...args: unknown[]) => console.warn('[WARN]', ...args),
  debug: (...args: unknown[]) => console.debug('[DEBUG]', ...args),
}
`;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function generateFileTree(answers: Answers): FileTree {
  const pattern = (answers.archPattern as string) ?? "layered";
  const variant = ARCH_TREES[pattern] ?? ARCH_TREES.layered;
  const tree = variant(answers);

  // Common files regardless of pattern
  tree[
    "README.md"
  ] = `# ${answers.projectName}\n\n> ${answers.projectType} · ${answers.archPattern}\n`;
  tree[
    ".env.example"
  ] = `# Copy to .env.local and fill in values\nPORT=3000\nNODE_ENV=development\n`;

  // Test setup
  const tooling = (answers.tooling as string[]) ?? [];
  if (tooling.includes("vitest")) {
    tree["src/__tests__/.gitkeep"] = "";
    tree[
      "vitest.config.ts"
    ] = `import { defineConfig } from 'vitest/config'\n\nexport default defineConfig({\n  test: {\n    globals: true,\n    environment: 'node',\n  },\n})\n`;
  }

  // Prettier config
  if (tooling.includes("prettier")) {
    tree[".prettierrc"] = JSON.stringify(
      { semi: false, singleQuote: true, tabWidth: 2, trailingComma: "es5" },
      null,
      2
    );
  }

  // Commitlint
  if (tooling.includes("commitlint")) {
    tree[
      "commitlint.config.cjs"
    ] = `module.exports = { extends: ['@commitlint/config-conventional'] }\n`;
  }

  return tree;
}
