import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./lib/tools/__tests__/setup.ts"],
    environment: "node",
    pool: "forks",
    forks: { singleFork: true },
    hookTimeout: 30000,
    testTimeout: 30000,
  },
});
