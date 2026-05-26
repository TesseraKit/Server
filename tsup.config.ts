import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "errors/index": "src/errors/index.ts",
    "auth/index": "src/auth/index.ts",
    "http/index": "src/http/index.ts",
    "rpc/index": "src/rpc/index.ts",
  },
  format: ["cjs", "esm"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  minify: false,
  external: ["effect", "@effect/rpc", "hono", "@tesserakit/core"],

  target: "es2022",
  platform: "neutral",

  banner: {
    js: "/* @tesserakit/server */",
  },

  onSuccess: async () => {
    console.log("Build completed successfully!");
  },
});
