// Server-only preload module: loads `.env.local` into process.env BEFORE any
// other server code evaluates. Import this as the FIRST line of server.ts,
// seed scripts, and standalone Node tooling. Next.js loads .env.local on its
// own, so app/ code (server components, API routes) does not need this.
//
// Do NOT import from client/browser code — uses `node:fs`.

import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) config({ path: envPath, quiet: true });
