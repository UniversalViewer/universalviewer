// eslint.config.js
const { defineConfig } = require("eslint/config");
const tsPlugin = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");
const reactPlugin = require("eslint-plugin-react");
const prettierConfig = require("eslint-config-prettier");

module.exports = defineConfig([
  {
    // Written by scripts/generate_pdfjs_assets.js and
    // scripts/generate_mediaelement_icons.js.
    ignores: [
      "src/content-handlers/iiif/modules/uv-pdfcenterpanel-module/js/*.js",
      "src/content-handlers/iiif/modules/uv-mediaelementcenterpanel-module/js/mejs-icons.js",
    ],
  },
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        sourceType: "module",
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      react: reactPlugin,
    },
    rules: {
      semi: "error",
      "prefer-const": "error",
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },
  prettierConfig,
]);
