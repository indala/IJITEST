# `tsx`

- **Installed Version**: `4.23.16` (`package.json` range: `^4.23.16`)
- **Dependency Type**: `devDependency`
- **Description**: TypeScript Execute (tsx): Node.js enhanced with esbuild to run TypeScript & ESM files
- **License**: `MIT`
- **Homepage**: https://tsx.hirok.io
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **CLI Binaries**: `tsx` (`./dist/cli.mjs`)
- **Export Subpaths**: `tsx/package.json`, `tsx`, `tsx/patch-repl`, `tsx/cjs`, `tsx/cjs/api`, `tsx/esm`, `tsx/esm/api`, `tsx/cli`, `tsx/suppress-warnings`, `tsx/preflight`, `tsx/repl`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `tsx/cjs/api` | `register` | `(options: RegisterOptions & { namespace: string; }) => NamespacedUnregister` | — |
| `tsx/cjs/api` | `require` | `(id: string, fromFile: string \| URL) => any` | — |
| `tsx/esm/api` | `register` | `(options: RegisterOptions & { namespace: string; }) => NamespacedUnregister` | — |
| `tsx/esm/api` | `tsImport` | `(specifier: string, options: string \| Options) => Promise<any>` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `tsx/esm/api` | `InitializationOptions` | — |
| `tsx/esm/api` | `NamespacedUnregister` | — |
| `tsx/esm/api` | `Register` | — |
| `tsx/esm/api` | `RegisterOptions` | — |
| `tsx/esm/api` | `ScopedImport` | — |
| `tsx/esm/api` | `Unregister` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
