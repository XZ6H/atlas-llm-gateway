import { resolve } from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./__tests__/setup.ts"],
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules", ".next", "e2e/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html", "lcov"],
      reportsDirectory: "./coverage",
      exclude: [
        "node_modules/**",
        ".next/**",
        "e2e/**",
        "**/*.config.*",
        "**/*.generated.*",
        "__tests__/helpers/**",
        "scripts/**",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
        // Per-directory minimums — stricter for contracts and data access
        "lib/schemas/**": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "lib/db/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "lib/actions/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "app/api/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "lib/ai/**": { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "."),
      "@of-fandom/db": resolve(__dirname, "../../packages/db/index.ts"),
    },
  },
})
