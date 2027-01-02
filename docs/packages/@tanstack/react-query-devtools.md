# `@tanstack/react-query-devtools`

- **Installed Version**: `5.108.9` (`package.json` range: `^5.108.9`)
- **Dependency Type**: `dependency`
- **Description**: Developer tools to interact with and visualize the TanStack/react-query cache
- **License**: `MIT`
- **Homepage**: https://tanstack.com/query
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Main**: `build/legacy/index.cjs`
- **Module (ESM)**: `build/legacy/index.js`
- **Types**: `build/legacy/index.d.ts`
- **Export Subpaths**: `@tanstack/react-query-devtools`, `@tanstack/react-query-devtools/production`, `@tanstack/react-query-devtools/build/modern/production.js`, `@tanstack/react-query-devtools/package.json`
- **Peer Dependencies**: `@tanstack/react-query@^5.108.9`, `@types/react@^18 || ^19`, `react@^18 || ^19`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@tanstack/react-query-devtools` | `ReactQueryDevtools` | `(props: DevtoolsOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |
| `@tanstack/react-query-devtools` | `ReactQueryDevtoolsPanel` | `(props: DevtoolsPanelOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |
| `@tanstack/react-query-devtools/production` | `ReactQueryDevtools` | `(props: DevtoolsOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |
| `@tanstack/react-query-devtools/production` | `ReactQueryDevtoolsPanel` | `(props: DevtoolsPanelOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |
| `@tanstack/react-query-devtools/build/modern/production.js` | `ReactQueryDevtools` | `(props: DevtoolsOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |
| `@tanstack/react-query-devtools/build/modern/production.js` | `ReactQueryDevtoolsPanel` | `(props: DevtoolsPanelOptions) => ReactElement<unknown, string \| JSXElementConstructor<any>> \| null` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@tanstack/react-query-devtools` | `DevtoolsPanelOptions` | The props of `ReactQueryDevtoolsPanel`, which renders the devtools panel inline. |

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`(declaration)`** (`build/legacy/ReactQueryDevtools-Dn-NQPoc.d.cts`): * @deprecated The devtools no longer add a `<style>` element, so they need no * nonce. This option does nothing. */
