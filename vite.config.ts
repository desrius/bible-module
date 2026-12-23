import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "src/web",
  plugins: [react(), {
    name: "bible-precache",
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter((path) => path.startsWith("assets/") && /\.(js|css)$/.test(path)).map((path) => `/${path}`);
      this.emitFile({ type: "asset", fileName: "precache.json", source: JSON.stringify(assets) });
    }
  }],
  build: { outDir: "../../dist", emptyOutDir: true },
  test: { root: ".", include: ["test/**/*.test.ts"] }
});
