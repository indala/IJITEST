# `react-dom`

- **Installed Version**: `19.3.1` (`package.json` range: `19.3.1`)
- **Dependency Type**: `dependency`
- **Description**: React package for working with the DOM.
- **License**: `MIT`
- **Homepage**: https://react.dev/
- **Project Usage**: Imported in **8** file(s)

## Package Entrypoints & Exports

- **Main**: `index.js`
- **Export Subpaths**: `react-dom`, `react-dom/client`, `react-dom/server`, `react-dom/server.browser`, `react-dom/server.bun`, `react-dom/server.edge`, `react-dom/server.node`, `react-dom/static`, `react-dom/static.browser`, `react-dom/static.edge`, `react-dom/static.node`, `react-dom/profiling`, `react-dom/test-utils`, `react-dom/package.json`
- **Peer Dependencies**: `react@^19.3.1`

## Usage in This Repository

- **Imported Subpaths**: `react-dom`, `react-dom/server`
- **Files**:
  - `src/app/(auth)/auth/setup-password/page.tsx`
  - `src/app/(panel)/admin/components/ApplicationDecisionButtons.tsx`
  - `src/components/layout/Navbar/MobileMenu.tsx`
  - `src/features/archives/components/JatsArticleContent.test.tsx`
  - `src/features/profile/components/ProfileFormActions.tsx`
  - `src/features/submissions/components/SubmissionDecisionActions.tsx`
  - `src/features/tracking/components/TrackManuscriptWidget.tsx`
  - `src/features/tracking/components/TrackSearchForm.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/app/(auth)/auth/setup-password/page.tsx` | `react-dom` | `{ useFormStatus }` |
| `src/app/(panel)/admin/components/ApplicationDecisionButtons.tsx` | `react-dom` | `{ useFormStatus }` |
| `src/components/layout/Navbar/MobileMenu.tsx` | `react-dom` | `{ createPortal }` |
| `src/features/archives/components/JatsArticleContent.test.tsx` | `react-dom/server` | `{ renderToStaticMarkup }` |
| `src/features/profile/components/ProfileFormActions.tsx` | `react-dom` | `{ useFormStatus }` |
| `src/features/submissions/components/SubmissionDecisionActions.tsx` | `react-dom` | `{ useFormStatus }` |
| `src/features/tracking/components/TrackManuscriptWidget.tsx` | `react-dom` | `{ useFormStatus }` |
| `src/features/tracking/components/TrackSearchForm.tsx` | `react-dom` | `{ useFormStatus }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `react-dom` | `createPortal` | `(children: ReactNode, container: Element \| DocumentFragment, key?: Key \| null \| undefined) => ReactPortal` | — |
| `react-dom` | `flushSync` | `(fn: () => R) => R` | — |
| `react-dom` | `unstable_batchedUpdates` | `(callback: (a: A) => R, a: A) => R` | — |
| `react-dom` | `useFormStatus` | `() => FormStatus` | — |
| `react-dom` | `useFormState` | `(action: (state: Awaited<State>) => State \| Promise<State>, initialState: Awaited<State>, permalink?: string \| undefined) => [state: Awaited<State>, dispatch: () => void, isPending: boolean]` | — |
| `react-dom` | `prefetchDNS` | `(href: string) => void` | — |
| `react-dom` | `preconnect` | `(href: string, options?: PreconnectOptions \| undefined) => void` | — |
| `react-dom` | `preload` | `(href: string, options?: PreloadOptions \| undefined) => void` | — |
| `react-dom` | `preloadModule` | `(href: string, options?: PreloadModuleOptions \| undefined) => void` | — |
| `react-dom` | `preinit` | `(href: string, options?: PreinitOptions \| undefined) => void` | — |
| `react-dom` | `preinitModule` | `(href: string, options?: PreinitModuleOptions \| undefined) => void` | — |
| `react-dom` | `requestFormReset` | `(form: HTMLFormElement) => void` | — |
| `react-dom` | `browser` | `(reason?: string \| (() => unknown) \| undefined) => BrowserUsable` | Creates an opaque Usable that opts a subtree into browser-only rendering. `reason` is diagnostic metadata: an SSR renderer uses it as the `cause` of the recoverable error it report |
| `react-dom/server` | `renderToPipeableStream` | `(children: ReactNode, options?: RenderToPipeableStreamOptions \| undefined) => PipeableStream` | Only available in the environments with [Node.js Streams](https://nodejs.dev/learn/nodejs-streams). |
| `react-dom/server` | `renderToString` | `(element: ReactNode, options?: ServerOptions \| undefined) => string` | Render a React element to its initial HTML. This should only be used on the server. React will return an HTML string. You can use this method to generate HTML on the server and sen |
| `react-dom/server` | `renderToStaticMarkup` | `(element: ReactNode, options?: ServerOptions \| undefined) => string` | Similar to `renderToString`, except this doesn't create extra DOM attributes such as `data-reactid`, that React uses internally. This is useful if you want to use React as a simple |
| `react-dom/server` | `renderToReadableStream` | `(children: ReactNode, options?: RenderToReadableStreamOptions \| undefined) => Promise<ReactDOMServerReadableStream>` | Only available in the environments with [Web Streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API) (this includes browsers, Deno, and some modern edge runtimes). |
| `react-dom/server` | `resume` | `(children: ReactNode, postponedState: PostponedState, options?: ResumeOptions \| undefined) => Promise<ReactDOMServerReadableStream>` | — |
| `react-dom/server` | `resumeToPipeableStream` | `(children: ReactNode, postponedState: PostponedState, options?: ResumeToPipeableStreamOptions \| undefined) => Promise<PipeableStream>` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `react-dom` | `version` | `string` | — |
| `react-dom/server` | `version` | `string` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `react-dom` | `FormStatusNotPending` | — |
| `react-dom` | `FormStatusPending` | — |
| `react-dom` | `FormStatus` | — |
| `react-dom` | `PreconnectOptions` | — |
| `react-dom` | `PreloadAs` | — |
| `react-dom` | `PreloadOptions` | — |
| `react-dom` | `PreloadModuleAs` | — |
| `react-dom` | `PreloadModuleOptions` | — |
| `react-dom` | `PreinitAs` | — |
| `react-dom` | `PreinitOptions` | — |
| `react-dom` | `PreinitModuleAs` | — |
| `react-dom` | `PreinitModuleOptions` | — |
| `react-dom` | `BrowserUsable` | — |
| `react-dom/server` | `BootstrapScriptDescriptor` | — |
| `react-dom/server` | `HeadersDescriptor` | The header content passed to `onHeaders` by `renderToPipeableStream`. Other server rendering APIs pass a `Headers` instance instead. React passes an empty object when there are no  |
| `react-dom/server` | `NonceOption` | A nonce string, or an object with separate nonces for scripts and styles. |
| `react-dom/server` | `ReactImportMap` | — |
| `react-dom/server` | `RenderToPipeableStreamOptions` | — |
| `react-dom/server` | `PipeableStream` | — |
| `react-dom/server` | `ServerOptions` | — |
| `react-dom/server` | `RenderToReadableStreamOptions` | — |
| `react-dom/server` | `ReactDOMServerReadableStream` | — |
| `react-dom/server` | `ResumeOptions` | — |
| `react-dom/server` | `ResumeToPipeableStreamOptions` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
