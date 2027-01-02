# `@types/react-dom`

- **Installed Version**: `19.3.0` (`package.json` range: `19.3.0`)
- **Dependency Type**: `devDependency`
- **Description**: TypeScript definitions for react-dom
- **License**: `MIT`
- **Homepage**: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Types**: `index.d.ts`
- **Export Subpaths**: `@types/react-dom`, `@types/react-dom/client`, `@types/react-dom/canary`, `@types/react-dom/server`, `@types/react-dom/server.browser`, `@types/react-dom/server.bun`, `@types/react-dom/server.edge`, `@types/react-dom/server.node`, `@types/react-dom/static`, `@types/react-dom/static.browser`, `@types/react-dom/static.edge`, `@types/react-dom/static.node`, `@types/react-dom/experimental`, `@types/react-dom/test-utils`, `@types/react-dom/package.json`
- **Peer Dependencies**: `@types/react@^19.3.0`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@types/react-dom` | `createPortal` | `(children: ReactNode, container: Element \| DocumentFragment, key?: Key \| null \| undefined) => ReactPortal` | — |
| `@types/react-dom` | `flushSync` | `(fn: () => R) => R` | — |
| `@types/react-dom` | `unstable_batchedUpdates` | `(callback: (a: A) => R, a: A) => R` | — |
| `@types/react-dom` | `useFormStatus` | `() => FormStatus` | — |
| `@types/react-dom` | `useFormState` | `(action: (state: Awaited<State>) => State \| Promise<State>, initialState: Awaited<State>, permalink?: string \| undefined) => [state: Awaited<State>, dispatch: () => void, isPending: boolean]` | — |
| `@types/react-dom` | `prefetchDNS` | `(href: string) => void` | — |
| `@types/react-dom` | `preconnect` | `(href: string, options?: PreconnectOptions \| undefined) => void` | — |
| `@types/react-dom` | `preload` | `(href: string, options?: PreloadOptions \| undefined) => void` | — |
| `@types/react-dom` | `preloadModule` | `(href: string, options?: PreloadModuleOptions \| undefined) => void` | — |
| `@types/react-dom` | `preinit` | `(href: string, options?: PreinitOptions \| undefined) => void` | — |
| `@types/react-dom` | `preinitModule` | `(href: string, options?: PreinitModuleOptions \| undefined) => void` | — |
| `@types/react-dom` | `requestFormReset` | `(form: HTMLFormElement) => void` | — |
| `@types/react-dom` | `browser` | `(reason?: string \| (() => unknown) \| undefined) => BrowserUsable` | Creates an opaque Usable that opts a subtree into browser-only rendering. `reason` is diagnostic metadata: an SSR renderer uses it as the `cause` of the recoverable error it report |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `@types/react-dom` | `version` | `string` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@types/react-dom` | `FormStatusNotPending` | — |
| `@types/react-dom` | `FormStatusPending` | — |
| `@types/react-dom` | `FormStatus` | — |
| `@types/react-dom` | `PreconnectOptions` | — |
| `@types/react-dom` | `PreloadAs` | — |
| `@types/react-dom` | `PreloadOptions` | — |
| `@types/react-dom` | `PreloadModuleAs` | — |
| `@types/react-dom` | `PreloadModuleOptions` | — |
| `@types/react-dom` | `PreinitAs` | — |
| `@types/react-dom` | `PreinitOptions` | — |
| `@types/react-dom` | `PreinitModuleAs` | — |
| `@types/react-dom` | `PreinitModuleOptions` | — |
| `@types/react-dom` | `BrowserUsable` | — |

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`(declaration)`** (`test-utils/index.d.ts`): * @deprecated Import `act` from `react` instead. */ act, } from "react";
