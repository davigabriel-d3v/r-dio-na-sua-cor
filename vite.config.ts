// The Lovable config supplies Vite, React, Tailwind, Nitro and the TanStack Start plugin.
// Explicitly enable file-based route generation so the Start plugin always crawls src/routes
// and writes the matching route tree before the client/server builds.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    router: {
      enableRouteGeneration: true,
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
    },
    // Keep the custom server entry used by the app's SSR error wrapper.
    server: { entry: "server" },
  },
});
