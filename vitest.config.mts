import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next", "tests/e2e", ".claude"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html"],
      include: ["app/**", "components/**", "features/**", "lib/**"],
      exclude: [".claude/**", "tests/**", "**/*.test.{ts,tsx}", "**/*.d.ts", "lib/testing/**", "**/database.types.ts", "**/*.generated.*", "supabase/**"],
    },
  },
});
