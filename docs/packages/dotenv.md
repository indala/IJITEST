# `dotenv`

- **Installed Version**: `18.0.10` (`package.json` range: `^18.0.10`)
- **Dependency Type**: `devDependency`
- **Description**: Loads environment variables from .env file
- **License**: `BSD-2-Clause`
- **Homepage**: https://github.com/motdotla/dotenv#readme
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `dist/index.cjs`
- **Types**: `dist/index.d.ts`
- **CLI Binaries**: `dotenv` (`./dist/cli.cjs`)
- **Export Subpaths**: `dotenv`, `dotenv/config`, `dotenv/config.js`, `dotenv/package.json`

## Usage in This Repository

- **Imported Subpaths**: `dotenv`
- **Files**:
  - `drizzle.config.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `drizzle.config.ts` | `dotenv` | `* as dotenv` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `dotenv` | `parse` | `(src: string \| Buffer<ArrayBufferLike>, options?: DotenvParseOptions \| undefined) => T` | Parses a string or buffer in the .env file format into an object. See https://dotenvx.com/docs |
| `dotenv` | `config` | `(options?: DotenvConfigOptions \| undefined) => DotenvConfigOutput` | Loads `.env` file contents into process.env by default. See https://dotenvx.com/docs |
| `dotenv` | `configDotenv` | `(options?: DotenvConfigOptions \| undefined) => DotenvConfigOutput` | Loads `.env` file contents into process.env. See https://dotenvx.com/docs |
| `dotenv` | `populate` | `(processEnv: DotenvPopulateInput, parsed: DotenvPopulateInput, options?: DotenvPopulateOptions \| undefined) => DotenvPopulateOutput` | Loads `source` json contents into `target` like process.env. See https://dotenvx.com/docs |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `dotenv` | `DotenvParseOutput` | — |
| `dotenv` | `DotenvPopulateOutput` | — |
| `dotenv` | `DotenvParseOptions` | — |
| `dotenv` | `DotenvConfigOptions` | — |
| `dotenv` | `DotenvConfigOutput` | — |
| `dotenv` | `DotenvError` | — |
| `dotenv` | `DotenvPopulateOptions` | — |
| `dotenv` | `DotenvPopulateInput` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
