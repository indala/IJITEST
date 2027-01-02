# `vaul`

- **Installed Version**: `1.1.2` (`package.json` range: `^1.1.2`)
- **Dependency Type**: `dependency`
- **Description**: Drawer component for React.
- **License**: `MIT`
- **Homepage**: https://vaul.emilkowal.ski/
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Main**: `./dist/index.js`
- **Module (ESM)**: `./dist/index.mjs`
- **Types**: `./dist/index.d.ts`
- **Peer Dependencies**: `react@^16.8 || ^17.0 || ^18.0 || ^19.0.0 || ^19.0.0-rc`, `react-dom@^16.8 || ^17.0 || ^18.0 || ^19.0.0 || ^19.0.0-rc`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `vaul` | `Content` | `(props: Omit<any, "ref"> & RefAttributes<HTMLDivElement>) => ReactNode` | — |
| `vaul` | `Handle` | `(props: Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref"> & { prev...) => ReactNode` | — |
| `vaul` | `NestedRoot` | `(__0: DialogProps) => Element` | — |
| `vaul` | `Overlay` | `(props: Omit<any, "ref"> & RefAttributes<HTMLDivElement>) => ReactNode` | — |
| `vaul` | `Portal` | `(props: any) => Element` | — |
| `vaul` | `Root` | `(__0: DialogProps) => Element` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `vaul` | `Drawer` | `{ Root: typeof Root; NestedRoot: typeof NestedRoot; Content: React.ForwardRefExoticComponent<Omit...` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `vaul` | `ContentProps` | — |
| `vaul` | `DialogProps` | — |
| `vaul` | `HandleProps` | — |
| `vaul` | `WithFadeFromProps` | — |
| `vaul` | `WithoutFadeFromProps` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
