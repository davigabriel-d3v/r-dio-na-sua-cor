import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Use the application's custom server entry for server-side error handling.
    server: { entry: "server" },
  },
});
