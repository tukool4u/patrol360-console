import globals from "globals";
import pluginJs from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";

export default [
    pluginJs.configs.recommended,
    {
        languageOptions: {
            sourceType: "module",
            globals: { ...globals.browser },
            parserOptions: { ecmaFeatures: { jsx: true } }
        },
        plugins: { "react-hooks": reactHooks },
        rules: {
            ...reactHooks.configs.recommended.rules,
            "no-unused-vars": 1,
            "no-undef": 2,
            "no-console": ["error", { "allow": ["warn", "error"] }],
            "react/jsx-uses-react": 0,
            "react/react-in-jsx-scope": 0
        }
    },
    {
        ignores: ["dist/", "coverage/", "node_modules/"]
    }
];
