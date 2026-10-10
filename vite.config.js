import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Served from https://wanderer-code.github.io/STR-kotob/
  base: "/STR-kotob/",
  plugins: [tailwindcss()],
  build: {
    target: "es2022",
    sourcemap: true,
  },
});
