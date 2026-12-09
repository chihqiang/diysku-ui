/** @type {import('prettier').Config} */
export default {
  semi: false,
  singleQuote: true,
  printWidth: 100,
  trailingComma: 'all',
  arrowParens: 'always',
  vueIndentScriptAndStyle: false,
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindStylesheet: './src/assets/styles/main.css',
  tailwindFunctions: ['cn', 'cva'],
}
