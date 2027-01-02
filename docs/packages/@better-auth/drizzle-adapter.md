# `@better-auth/drizzle-adapter`

- **Installed Version**: `1.7.32` (`package.json` range: `^1.7.32`)
- **Dependency Type**: `dependency`
- **Description**: Drizzle adapter for Better Auth
- **License**: `MIT`
- **Homepage**: https://www.better-auth.com/docs/adapters/drizzle
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/index.mjs`
- **Module (ESM)**: `./dist/index.mjs`
- **Types**: `./dist/index.d.mts`
- **Export Subpaths**: `@better-auth/drizzle-adapter`, `@better-auth/drizzle-adapter/relations-v2`
- **Peer Dependencies**: `@better-auth/core@^1.7.32`, `@better-auth/utils@^0.4.2 || ^0.5.0`, `drizzle-orm@^0.45.2 || >=1.0.0-rc.1 <2.0.0`

## Usage in This Repository

- **Imported Subpaths**: `@better-auth/drizzle-adapter`
- **Files**:
  - `src/lib/auth.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/auth.ts` | `@better-auth/drizzle-adapter` | `{ drizzleAdapter }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@better-auth/drizzle-adapter` | `drizzleAdapter` | `(db: DB, config: DrizzleAdapterConfig) => (options: BetterAuthOptions) => DBAdapter<BetterAuthOptions>` | — |
| `@better-auth/drizzle-adapter/relations-v2` | `drizzleAdapter` | `(db: DB, config: DrizzleAdapterConfig) => (options: BetterAuthOptions) => DBAdapter<BetterAuthOptions>` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@better-auth/drizzle-adapter` | `DB` | — |
| `@better-auth/drizzle-adapter` | `DrizzleAdapterConfig` | — |
| `@better-auth/drizzle-adapter/relations-v2` | `DB` | — |
| `@better-auth/drizzle-adapter/relations-v2` | `DrizzleAdapterConfig` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
