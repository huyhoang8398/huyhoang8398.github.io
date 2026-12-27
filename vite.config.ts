import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the site also works under a sub-path such as /my-project/.
  base: "./",
  // Three.js is most of the bundle and is loaded after the text is on screen.
  build: { chunkSizeWarningLimit: 1400 },
});
