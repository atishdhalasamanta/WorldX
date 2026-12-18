import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { "varsIgnorePattern": "^_", "argsIgnorePattern": "^_" }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "scripts/**",
    "scratch/**",
    // One-off root utility scripts (CommonJS):
    "add-last-missing.js",
    "add-missing.js",
    "check-exports-fixed.js",
    "check-exports-v2.js",
    "check-exports.js",
    "clean-rewrite-index.js",
    "final-clean-index.js",
    "find-duplicates.js",
    "fix-create-wrappers.js",
    "fix-index.js",
    "gen-all-wrappers.js",
    "gen-wrappers.js",
    "rewrite-index-v2.js",
    "rewrite-index.js",
    "test-regex.js",
    "test-regex2.js",
    "test-regex16.js",
    "test-regex7.js",
    "check-ast.cjs",
    "check-backticks.cjs",
    "check-comments.cjs",
    "check-quotes.cjs",
    "count-tags.cjs",
    "find-error.cjs",
    "find-syntax-error.cjs",
    "get-diag.cjs",
    "debug-pkce.cjs",
    "debug-pkce2.cjs",
    "fix-musicplayer.cjs",
    "scripts/recolor-cosmic.cjs",
  ]),
]);

export default eslintConfig;
