// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const prettierConfig = require("eslint-config-prettier");

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ["dist/*", "coverage/*", "supabase/functions/*"],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native-paper",
              importNames: ["HelperText"],
              message: "Use HelperText from @/components/HelperText (unlimited font scale).",
            },
          ],
        },
      ],
    },
  },
  {
    // The wrapper is the one place that wraps Paper's HelperText.
    files: ["src/components/HelperText.tsx"],
    rules: { "no-restricted-imports": "off" },
  },
]);
