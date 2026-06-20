import { defineConfig } from "@trigger.dev/sdk/v3"

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "proj_of_fandom_placeholder",
  runtime: "node",
  logLevel: "info",
  maxDuration: 600, // 10 minutes max per task
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      factor: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 30_000,
      randomize: true,
    },
  },
  dirs: ["./trigger"],
})
