import globals from "globals";
import pluginJs from "@eslint/js";

export default [
    pluginJs.configs.recommended,
    {
        languageOptions: {
            sourceType: "module",
            globals: { ...globals.node }
        }
    },
    {
        ignores: [".git/", "coverage/", "node_modules/"]
    },
    {
        rules: {
            "no-unused-vars": 1,
            "no-undef": 2,
            "no-console": ["error", { "allow": ["warn", "error"] }]
        }
    }
];
