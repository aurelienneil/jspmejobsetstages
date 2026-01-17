import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
     rules: {
      // Désactiver toutes les erreurs "Unexpected any"
      "@typescript-eslint/no-explicit-any": "off",

      // Désactiver les variables importées mais non utilisées
      "@typescript-eslint/no-unused-vars": "off",

      // Désactiver les warnings React pour les apostrophes et guillemets
      "react/no-unescaped-entities": "off",

      // Éviter le blocage sur images non optimisées
      "@next/next/no-img-element": "off",

      // Facultatif : supprime les erreurs liées aux hooks (parfois trop strictes)
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];

export default eslintConfig;
