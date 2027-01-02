# `drizzle-zod`

- **Installed Version**: `0.8.3` (`package.json` range: `^0.8.3`)
- **Dependency Type**: `dependency`
- **Description**: Generate Zod schemas from Drizzle ORM schemas
- **License**: `Apache-2.0`
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `./index.cjs`
- **Module (ESM)**: `./index.mjs`
- **Types**: `./index.d.ts`
- **Export Subpaths**: `drizzle-zod`
- **Peer Dependencies**: `drizzle-orm@>=0.36.0`, `zod@^3.25.0 || ^4.0.0`

## Usage in This Repository

- **Imported Subpaths**: `drizzle-zod`
- **Files**:
  - `src/db/validation.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/db/validation.ts` | `drizzle-zod` | `{ createInsertSchema, createSelectSchema }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `drizzle-zod` | `createSchemaFactory` | `(options?: CreateSchemaFactoryOptions<TCoerce> \| undefined) => { createSelectSchema: CreateSelectSchema<TCoerce>; createInsertSchema: Create...` | — |
| `drizzle-zod` | `createSelectSchema` | `(table: TTable) => BuildSchema<"select", TTable["_"]["columns"], undefined, undefined>` | — |
| `drizzle-zod` | `createInsertSchema` | `(table: TTable) => BuildSchema<"insert", TTable["_"]["columns"], undefined, undefined>` | — |
| `drizzle-zod` | `createUpdateSchema` | `(table: TTable) => BuildSchema<"update", TTable["_"]["columns"], undefined, undefined>` | — |
| `drizzle-zod` | `isColumnType` | `(column: Column<ColumnBaseConfig<ColumnDataType, string>, object, object>, columnTypes: string[]) => boolean` | — |
| `drizzle-zod` | `isWithEnum` | `(column: Column<ColumnBaseConfig<ColumnDataType, string>, object, object>) => boolean` | — |
| `drizzle-zod` | `isPgEnum` | `(entity: any) => boolean` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `drizzle-zod` | `bufferSchema` | `zod.ZodType<Buffer, unknown, zod.core.$ZodTypeInternals<Buffer, unknown>>` | — |
| `drizzle-zod` | `jsonSchema` | `zod.ZodType<Json, unknown, zod.core.$ZodTypeInternals<Json, unknown>>` | — |
| `drizzle-zod` | `literalSchema` | `zod.ZodUnion<readonly [zod.ZodString, zod.ZodNumber, zod.ZodBoolean, zod.ZodNull]>` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `drizzle-zod` | `GetZodType` | — |
| `drizzle-zod` | `HandleColumn` | — |
| `drizzle-zod` | `Conditions` | — |
| `drizzle-zod` | `BuildRefine` | — |
| `drizzle-zod` | `BuildSchema` | — |
| `drizzle-zod` | `NoUnknownKeys` | — |
| `drizzle-zod` | `CreateSelectSchema` | — |
| `drizzle-zod` | `CreateInsertSchema` | — |
| `drizzle-zod` | `CreateUpdateSchema` | — |
| `drizzle-zod` | `CreateSchemaFactoryOptions` | — |
| `drizzle-zod` | `Json` | — |
| `drizzle-zod` | `IsNever` | — |
| `drizzle-zod` | `IsEnumDefined` | — |
| `drizzle-zod` | `ColumnIsGeneratedAlwaysAs` | — |
| `drizzle-zod` | `GetSelection` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
