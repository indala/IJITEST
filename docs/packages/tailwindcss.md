# `tailwindcss`

- **Installed Version**: `4.3.5` (`package.json` range: `^4.3.5`)
- **Dependency Type**: `devDependency`
- **Description**: A utility-first CSS framework for rapidly building custom user interfaces.
- **License**: `MIT`
- **Homepage**: https://tailwindcss.com
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Export Subpaths**: `tailwindcss`, `tailwindcss/plugin`, `tailwindcss/plugin.js`, `tailwindcss/defaultTheme`, `tailwindcss/defaultTheme.js`, `tailwindcss/colors`, `tailwindcss/colors.js`, `tailwindcss/lib/util/flattenColorPalette`, `tailwindcss/lib/util/flattenColorPalette.js`, `tailwindcss/package.json`, `tailwindcss/index.css`, `tailwindcss/index`, `tailwindcss/preflight.css`, `tailwindcss/preflight`, `tailwindcss/theme.css`, `tailwindcss/theme`, `tailwindcss/utilities.css`, `tailwindcss/utilities`

## Usage in This Repository

- **Imported Subpaths**: `tailwindcss`
- **Files**:
  - `src/app/globals.css`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `tailwindcss` | `compile` | `(css: string, opts?: CompileOptions \| undefined) => Promise<{ sources: { base: string; pattern: string; negated: boolean; }[]; ro...` | — |
| `tailwindcss` | `compileAst` | `(input: AstNode[], opts?: CompileOptions \| undefined) => Promise<{ sources: { base: string; pattern: string; negated: boolean; }[]; ro...` | — |
| `tailwindcss` | `default` | `() => void` | — |
| `tailwindcss/plugin` | `default` | `(handler: PluginFn, config?: Partial<UserConfig> \| undefined) => PluginWithConfig` | — |
| `tailwindcss/plugin.js` | `default` | `(handler: PluginFn, config?: Partial<UserConfig> \| undefined) => PluginWithConfig` | — |
| `tailwindcss/lib/util/flattenColorPalette` | `default` | `(colors: Colors) => Record<string, string>` | — |
| `tailwindcss/lib/util/flattenColorPalette.js` | `default` | `(colors: Colors) => Record<string, string>` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `tailwindcss/defaultTheme` | `default` | `{ accentColor: ({ theme }: PluginUtils) => any; animation: { none: string; spin: string; ping: st...` | — |
| `tailwindcss/defaultTheme.js` | `default` | `{ accentColor: ({ theme }: PluginUtils) => any; animation: { none: string; spin: string; ping: st...` | — |
| `tailwindcss/colors` | `default` | `{ inherit: string; current: string; transparent: string; black: string; white: string; slate: { "...` | — |
| `tailwindcss/colors.js` | `default` | `{ inherit: string; current: string; transparent: string; black: string; white: string; slate: { "...` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `tailwindcss` | `Config` | — |
| `tailwindcss` | `DecodedSourceMap` | A "decoded" sourcemap |
| `tailwindcss` | `Features` | `None`, `AtApply`, `AtImport`, `JsPluginCompat`, `ThemeFunction`, `Utilities`, `Variants`, `AtTheme` |
| `tailwindcss` | `Polyfills` | `None`, `AtProperty`, `ColorMix`, `All` |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
