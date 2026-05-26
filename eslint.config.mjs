import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import stylistic from "@stylistic/eslint-plugin";

/** @type {import("eslint").Linter.FlatConfig[]} */
export default [
	// ── Global ignores ──────────────────────────────────────────────────────
	{
		ignores: ["dist/**", "node_modules/**", "coverage/**", "*.config.*"],
	},

	// ── TypeScript source files ──────────────────────────────────────────────
	{
		files: ["src/**/*.ts", "test/**/*.ts"],
		languageOptions: {
			parser: tsParser,
			parserOptions: {
				project: "./tsconfig.test.json",
				ecmaVersion: "latest",
				sourceType: "module",
			},
		},
		plugins: {
			"@typescript-eslint": tsPlugin,
			"@stylistic": stylistic,
		},
		rules: {
			// ── Spread recommended rules explicitly ──────────────────────────────
			...tsPlugin.configs.recommended.rules,

			// ── Imports ─────────────────────────────────────────────────────────
			"@typescript-eslint/consistent-type-imports": [
				"error",
				{ prefer: "type-imports", fixStyle: "inline-type-imports" },
			],
			"@typescript-eslint/no-import-type-side-effects": "error",

			// ── Variables ────────────────────────────────────────────────────────
			"@typescript-eslint/no-unused-vars": [
				"error",
				{ argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
			],

			// ── Type safety ──────────────────────────────────────────────────────
			"@typescript-eslint/no-explicit-any": "warn",
			"@typescript-eslint/no-unsafe-assignment": "off",
			"@typescript-eslint/no-unsafe-member-access": "off",
			"@typescript-eslint/no-unsafe-call": "off",
			"@typescript-eslint/no-unsafe-return": "off",

			// ── Verbosity — turn off rules that add noise without value here ─────
			"@typescript-eslint/explicit-function-return-type": "off",
			"@typescript-eslint/explicit-module-boundary-types": "off",
		},
	},
];
