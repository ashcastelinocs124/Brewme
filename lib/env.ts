import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

// Auto-load .env.local for non-Next runtime contexts (seed scripts, migrations, tests).
// Next.js already loads .env.local automatically — dotenv won't override existing values.
const envPath = resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) config({ path: envPath, quiet: true });

const schema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  DEEPGRAM_API_KEY: z.string().min(1),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DEMO_FORCE_PAYMENT_FAIL: z
    .string()
    .optional()
    .transform((v) => v === "true"),
});

export const env = schema.parse(process.env);
