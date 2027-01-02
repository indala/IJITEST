# `lenis`

- **Installed Version**: `1.3.32` (`package.json` range: `^1.3.32`)
- **Dependency Type**: `dependency`
- **Description**: How smooth scroll should be
- **License**: `MIT`
- **Homepage**: https://github.com/darkroomengineering/lenis
- **Project Usage**: Imported in **3** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/lenis.mjs`
- **Module (ESM)**: `./dist/lenis.mjs`
- **Types**: `./dist/lenis.d.ts`
- **Export Subpaths**: `lenis`, `lenis/react`, `lenis/snap`, `lenis/vue`, `lenis/nuxt`, `lenis/nuxt/runtime/*`, `lenis/dist/*`
- **Peer Dependencies**: `@nuxt/kit@>=3.0.0`, `react@>=17.0.0`, `vue@>=3.0.0`

## Usage in This Repository

- **Imported Subpaths**: `lenis/react`
- **Files**:
  - `src/components/common/ScrollToTop.tsx`
  - `src/components/layout/PageHeaderScroll.tsx`
  - `src/providers/SmoothScroll.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/components/common/ScrollToTop.tsx` | `lenis/react` | `{ useLenis }` |
| `src/components/layout/PageHeaderScroll.tsx` | `lenis/react` | `{ useLenis }` |
| `src/providers/SmoothScroll.tsx` | `lenis/react` | `{ ReactLenis }` |
| `src/providers/SmoothScroll.tsx` | `lenis/react` | `{ LenisRef }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `lenis/react` | `useLenis` | `(callback?: ScrollCallback \| undefined, deps?: unknown[] \| undefined, priority?: number \| undefined) => Lenis \| undefined` | Hook to access the Lenis instance and its methods |
| `lenis/react` | `LenisContext` | `(props: ProviderProps<LenisContextValue \| null>) => ReactNode` | — |
| `lenis/react` | `ReactLenis` | `(props: Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref"> & { root...) => ReactNode` | React component to setup a Lenis instance |
| `lenis/react` | `Lenis` | `(props: Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref"> & { root...) => ReactNode` | React component to setup a Lenis instance |
| `lenis/react` | `default` | `(props: Omit<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref"> & { root...) => ReactNode` | React component to setup a Lenis instance |
| `lenis/vue` | `useLenis` | `(callback?: ScrollCallback \| undefined, priority?: number \| undefined) => ComputedRef<Lenis \| undefined>` | — |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `lenis` | `default` | `(__0?: LenisOptions \| undefined) => Lenis` | `nestedInstances`, `reducedMotionMediaQuery`, `isTouching`, `isIos`, `time`, `userData`, `lastVelocity`, `velocity`, `direction`, `options`, `targetScroll`, `animatedScroll`, `animate`, `emitter`, `dimensions` | — |
| `lenis/snap` | `default` | `(lenis: Lenis, __1?: SnapOptions \| undefined) => Snap` | `lenis`, `options`, `elements`, `snaps`, `viewport`, `isStopped`, `onSnapDebounced`, `currentSnapIndex`, `destroy`, `start`, `stop`, `add`, `addElement`, `addElements`, `onWindowResize` | Snap class to handle the snap functionality |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `lenis/vue` | `VueLenis` | `any` | — |
| `lenis/vue` | `Lenis` | `any` | — |
| `lenis/vue` | `default` | `Plugin` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `lenis/react` | `LenisContextValue` | — |
| `lenis/react` | `LenisProps` | — |
| `lenis/react` | `LenisRef` | — |
| `lenis` | `OnUpdateCallback` | — |
| `lenis` | `OnStartCallback` | — |
| `lenis` | `FromToOptions` | — |
| `lenis` | `UserData` | — |
| `lenis` | `Scrolling` | — |
| `lenis` | `LenisEvent` | — |
| `lenis` | `ScrollCallback` | — |
| `lenis` | `VirtualScrollCallback` | — |
| `lenis` | `VirtualScrollData` | — |
| `lenis` | `Orientation` | — |
| `lenis` | `GestureOrientation` | — |
| `lenis` | `EasingFunction` | — |
| `lenis` | `ScrollToOptions` | — |
| `lenis` | `LenisOptions` | — |
| `lenis/snap` | `SnapItem` | — |
| `lenis/snap` | `OnSnapCallback` | — |
| `lenis/snap` | `SnapOptions` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
