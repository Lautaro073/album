import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [...nextVitals, ...nextTs];

eslintConfig.unshift({
  ignores: [".next/**", "node_modules/**", ".agents/**", "coverage/**", "dist/**"],
});

export default eslintConfig;
