# `shadcn`

- **Installed Version**: `4.24.1` (`package.json` range: `^4.24.1`)
- **Dependency Type**: `devDependency`
- **Description**: Add components to your apps.
- **License**: `MIT`
- **Homepage**: https://ui.shadcn.com
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **CLI Binaries**: `shadcn` (`./dist/index.js`)
- **Export Subpaths**: `shadcn`, `shadcn/registry`, `shadcn/schema`, `shadcn/mcp`, `shadcn/utils`, `shadcn/icons`, `shadcn/preset`, `shadcn/tailwind.css`

## Usage in This Repository

- **Imported Subpaths**: `shadcn/tailwind.css`
- **Files**:
  - `src/app/globals.css`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `shadcn` | `fetchTree` | `(style: string, tree: any) => Promise<({ name: string; type: "registry:base"; $schema?: string \| undefined;...` | **DEPRECATED**: This function is deprecated and will be removed in a future version. |
| `shadcn` | `getRegistryIcons` | `() => Promise<Record<string, Record<string, string>>>` | — |
| `shadcn` | `getRegistryStyles` | `() => Promise<{ name: string; label: string; }[]>` | — |
| `shadcn/mcp` | `createServer` | `() => McpServer` | Create a new shadcn MCP server with every tool registered. Each connection should get its own instance. |
| `shadcn/utils` | `createStyleMap` | `(input: string) => Record<string, string>` | — |
| `shadcn/utils` | `transformFont` | `(opts: any) => Promise<SourceFile>` | — |
| `shadcn/utils` | `transformIcons` | `(opts: any) => Promise<SourceFile>` | — |
| `shadcn/utils` | `transformMenu` | `(opts: any) => Promise<SourceFile>` | — |
| `shadcn/utils` | `transformRender` | `(opts: any) => Promise<SourceFile>` | — |
| `shadcn/utils` | `transformStyle` | `(source: string, __1: { styleMap: Record<string, string>; transformers?: TransformerStyle<SourceFile>[] \| und...) => Promise<string>` | — |
| `shadcn/icons` | `getIconModuleSpecifier` | `(template: string) => string \| undefined` | — |
| `shadcn/icons` | `parseImportTemplate` | `(template: string) => ParsedImport[]` | — |
| `shadcn/icons` | `parseUsageTemplate` | `(usage: string) => ParsedUsage` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `shadcn/mcp` | `server` | `McpServer` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `shadcn/icons` | `ParsedImport` | — |
| `shadcn/icons` | `ParsedUsage` | — |

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`fetchTree`** (`shadcn`): This function is deprecated and will be removed in a future version.
