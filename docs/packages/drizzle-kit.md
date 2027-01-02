# `drizzle-kit`

- **Installed Version**: `0.31.11` (`package.json` range: `^0.31.11`)
- **Dependency Type**: `devDependency`
- **License**: `MIT`
- **Homepage**: https://orm.drizzle.team
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **CLI Binaries**: `drizzle-kit` (`./bin.cjs`)
- **Export Subpaths**: `drizzle-kit`, `drizzle-kit/api`

## Usage in This Repository

- **Imported Subpaths**: `drizzle-kit`
- **Files**:
  - `drizzle.config.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `drizzle.config.ts` | `drizzle-kit` | `{ defineConfig }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `drizzle-kit` | `defineConfig` | `(config: Config) => Config` | **You are currently using version 0.21.0+ of drizzle-kit. If you have just upgraded to this version, please make sure to read the changelog to understand what changes have been mad |
| `drizzle-kit/api` | `generateDrizzleJson` | `(imports: Record<string, unknown>, prevId?: string \| undefined, schemaFilters?: string[] \| undefined, casing?: "snake_case" \| "camelCase" \| undefined) => any` | — |
| `drizzle-kit/api` | `generateMigration` | `(prev: any, cur: any) => Promise<string[]>` | — |
| `drizzle-kit/api` | `generateMySQLDrizzleJson` | `(imports: Record<string, unknown>, prevId?: string \| undefined, casing?: "snake_case" \| "camelCase" \| undefined) => Promise<any>` | — |
| `drizzle-kit/api` | `generateMySQLMigration` | `(prev: any, cur: any) => Promise<string[]>` | — |
| `drizzle-kit/api` | `generateSQLiteDrizzleJson` | `(imports: Record<string, unknown>, prevId?: string \| undefined, casing?: "snake_case" \| "camelCase" \| undefined) => Promise<any>` | — |
| `drizzle-kit/api` | `generateSQLiteMigration` | `(prev: any, cur: any) => Promise<string[]>` | — |
| `drizzle-kit/api` | `generateSingleStoreDrizzleJson` | `(imports: Record<string, unknown>, prevId?: string \| undefined, casing?: "snake_case" \| "camelCase" \| undefined) => Promise<any>` | — |
| `drizzle-kit/api` | `generateSingleStoreMigration` | `(prev: any, cur: any) => Promise<string[]>` | — |
| `drizzle-kit/api` | `pushMySQLSchema` | `(imports: Record<string, unknown>, drizzleInstance: MySql2Database<any>, databaseName: string) => Promise<{ hasDataLoss: boolean; warnings: string[]; statementsToExecute: stri...` | — |
| `drizzle-kit/api` | `pushSQLiteSchema` | `(imports: Record<string, unknown>, drizzleInstance: LibSQLDatabase<any>) => Promise<{ hasDataLoss: boolean; warnings: string[]; statementsToExecute: stri...` | — |
| `drizzle-kit/api` | `pushSchema` | `(imports: Record<string, unknown>, drizzleInstance: PgDatabase<any, Record<string, never>, ExtractTablesWithRelations<Record<string, never>>>, schemaFilters?: string[] \| undefined, tablesFilter?: string[] \| undefined, extensionsFilters?: "postgis"[] \| undefined) => Promise<{ hasDataLoss: boolean; warnings: string[]; statementsToExecute: stri...` | — |
| `drizzle-kit/api` | `pushSingleStoreSchema` | `(imports: Record<string, unknown>, drizzleInstance: SingleStoreDriverDatabase<any>, databaseName: string) => Promise<{ hasDataLoss: boolean; warnings: string[]; statementsToExecute: stri...` | — |
| `drizzle-kit/api` | `startStudioMySQLServer` | `(imports: Record<string, unknown>, credentials: any, options?: { host?: string \| undefined; port?: number \| undefined; casing?: "snake_case" \| "camelC...) => Promise<void>` | — |
| `drizzle-kit/api` | `startStudioPostgresServer` | `(imports: Record<string, unknown>, credentials: any, options?: { host?: string \| undefined; port?: number \| undefined; casing?: "snake_case" \| "camelC...) => Promise<void>` | — |
| `drizzle-kit/api` | `startStudioSQLiteServer` | `(imports: Record<string, unknown>, credentials: SqliteCredentials \| { driver: "d1"; binding: D1Database; }, options?: { host?: string \| undefined; port?: number \| undefined; casing?: "snake_case" \| "camelC...) => Promise<void>` | — |
| `drizzle-kit/api` | `startStudioSingleStoreServer` | `(imports: Record<string, unknown>, credentials: any, options?: { host?: string \| undefined; port?: number \| undefined; casing?: "snake_case" \| "camelC...) => Promise<void>` | — |
| `drizzle-kit/api` | `upPgSnapshot` | `(snapshot: Record<string, unknown>) => Record<string, unknown> \| { version: "7"; dialect: "postgresql"; tables: Reco...` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `drizzle-kit` | `Config` | **You are currently using version 0.21.0+ of drizzle-kit. If you have just upgraded to this version, please make sure to read the changelog to understand what changes have been mad |
| `drizzle-kit/api` | `DrizzleMySQLSnapshotJSON` | — |
| `drizzle-kit/api` | `DrizzleSQLiteSnapshotJSON` | — |
| `drizzle-kit/api` | `DrizzleSingleStoreSnapshotJSON` | — |
| `drizzle-kit/api` | `DrizzleSnapshotJSON` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
