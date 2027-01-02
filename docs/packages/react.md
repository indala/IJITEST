# `react`

- **Installed Version**: `19.3.1` (`package.json` range: `19.3.1`)
- **Dependency Type**: `dependency`
- **Description**: React is a JavaScript library for building user interfaces.
- **License**: `MIT`
- **Homepage**: https://react.dev/
- **Project Usage**: Imported in **184** file(s)

## Package Entrypoints & Exports

- **Main**: `index.js`
- **Export Subpaths**: `react`, `react/package.json`, `react/jsx-runtime`, `react/jsx-dev-runtime`, `react/compiler-runtime`

## Usage in This Repository

- **Imported Subpaths**: `react`
- **Files**:
  - `src/actions/sections.ts`
  - `src/actions/settings.ts`
  - `src/app/(auth)/auth/forgot-password/page.tsx`
  - `src/app/(auth)/auth/setup-password/page.tsx`
  - `src/app/(auth)/layout.tsx`
  - `src/app/(auth)/login/LoginClient.tsx`
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(auth)/review/invitation/[token]/page.tsx`
  - `src/app/(main)/archives/[volume]/[issue]/page.tsx`
  - `src/app/(main)/archives/[volume]/page.tsx`
  - `src/app/(main)/error.tsx`
  - `src/app/(main)/layout.tsx`
  - `src/app/(main)/page.tsx`
  - `src/app/(main)/payment/[id]/page.tsx`
  - `src/app/(main)/track/page.tsx`
  - `src/app/(panel)/PanelShell.tsx`
  - `src/app/(panel)/admin/applications/[id]/page.tsx`
  - `src/app/(panel)/admin/components/ApplicationDecisionButtons.tsx`
  - `src/app/(panel)/admin/components/InviteEditorModal.tsx`
  - `src/app/(panel)/admin/email-templates/EmailTemplatesManager.tsx`
  - ...and 164 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/actions/sections.ts` | `react` | `"server-only"; import { cache }` |
| `src/actions/settings.ts` | `react` | `"server-only" import { cache }` |
| `src/app/(auth)/auth/forgot-password/page.tsx` | `react` | `{ useState, useActionState }` |
| `src/app/(auth)/auth/setup-password/page.tsx` | `react` | `{ useState, useEffect, Suspense, useActionState }` |
| `src/app/(auth)/layout.tsx` | `react` | `{ ReactNode }` |
| `src/app/(auth)/login/LoginClient.tsx` | `react` | `{ useState, type SubmitEvent }` |
| `src/app/(auth)/login/page.tsx` | `react` | `{ Suspense }` |
| `src/app/(auth)/review/invitation/[token]/page.tsx` | `react` | `{ useState, useTransition, useEffect, use, Suspense, useCallback }` |
| `src/app/(main)/archives/[volume]/page.tsx` | `react` | `{ Suspense }` |
| `src/app/(main)/archives/[volume]/[issue]/page.tsx` | `react` | `{ Suspense }` |
| `src/app/(main)/error.tsx` | `react` | `{ useEffect }` |
| `src/app/(main)/layout.tsx` | `react` | `{ ReactNode }` |
| `src/app/(main)/layout.tsx` | `react` | `{ Suspense }` |
| `src/app/(main)/page.tsx` | `react` | `{ Suspense }` |
| `src/app/(main)/payment/[id]/page.tsx` | `react` | `{ Suspense }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `react` | `createElement` | `(type: "input", props?: (InputHTMLAttributes<HTMLInputElement> & ClassAttributes<HTMLInputElement>) \| null \| un..., ...children: ReactNode[]) => DetailedReactHTMLElement<InputHTMLAttributes<HTMLInputElement>, HTMLInputElem...` | — |
| `react` | `cloneElement` | `(element: DetailedReactHTMLElement<P, T>, props?: P \| undefined, ...children: ReactNode[]) => DetailedReactHTMLElement<P, T>` | — |
| `react` | `createContext` | `(defaultValue: T) => Context<T>` | Lets you create a {@link Context} that components can provide or read. |
| `react` | `isValidElement` | `(object: {} \| null \| undefined) => boolean` | — |
| `react` | `createRef` | `() => RefObject<T \| null>` | — |
| `react` | `forwardRef` | `(render: ForwardRefRenderFunction<T, PropsWithoutRef<P>>) => ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>>` | Lets your component expose a DOM node to a parent component using a ref. |
| `react` | `memo` | `(Component: FunctionComponent<P>, propsAreEqual?: ((prevProps: Readonly<P>, nextProps: Readonly<P>) => boolean) \| undefined) => NamedExoticComponent<P>` | Lets you skip re-rendering a component when its props are unchanged. |
| `react` | `lazy` | `(load: () => Promise<{ default: T; }>) => LazyExoticComponent<T>` | Lets you defer loading a component’s code until it is rendered for the first time. |
| `react` | `useContext` | `(context: Context<T>) => T` | Accepts a context object (the value returned from `React.createContext`) and returns the current context value, as given by the nearest context provider for the given context. |
| `react` | `useState` | `(initialState: S \| (() => S)) => [S, Dispatch<SetStateAction<S>>]` | Returns a stateful value, and a function to update it. |
| `react` | `useReducer` | `(reducer: (prevState: S, ...args: A) => S, initialState: S) => [S, ActionDispatch<A>]` | An alternative to `useState`. `useReducer` is usually preferable to `useState` when you have complex state logic that involves multiple sub-values. It also lets you optimize perfor |
| `react` | `useRef` | `(initialValue: T) => RefObject<T>` | `useRef` returns a mutable ref object whose `.current` property is initialized to the passed argument (`initialValue`). The returned object will persist for the full lifetime of th |
| `react` | `useLayoutEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | The signature is identical to `useEffect`, but it fires synchronously after all DOM mutations. Use this to read layout from the DOM and synchronously re-render. Updates scheduled i |
| `react` | `useEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | Accepts a function that contains imperative, possibly effectful code. |
| `react` | `useEffectEvent` | `(callback: T) => T` | — |
| `react` | `useImperativeHandle` | `(ref: Ref<T> \| undefined, init: () => R, deps?: DependencyList \| undefined) => void` | `useImperativeHandle` customizes the instance value that is exposed to parent components when using `ref`. As always, imperative code using refs should be avoided in most cases. |
| `react` | `useCallback` | `(callback: T, deps: DependencyList) => T` | `useCallback` will return a memoized version of the callback that only changes if one of the `inputs` has changed. |
| `react` | `useMemo` | `(factory: () => T, deps: DependencyList) => T` | `useMemo` will only recompute the memoized value when one of the `deps` has changed. |
| `react` | `useDebugValue` | `(value: T, format?: ((value: T) => any) \| undefined) => void` | `useDebugValue` can be used to display a label for custom hooks in React DevTools. NOTE: We don’t recommend adding debug values to every custom hook. It’s most valuable for custom  |
| `react` | `useDeferredValue` | `(value: T, initialValue?: T \| undefined) => T` | Returns a deferred version of the value that may “lag behind” it. This is commonly used to keep the interface responsive when you have something that renders immediately based on u |
| `react` | `useTransition` | `() => [boolean, TransitionStartFunction]` | Allows components to avoid undesirable loading states by waiting for content to load before transitioning to the next screen. It also allows components to defer slower, data fetchi |
| `react` | `startTransition` | `(scope: TransitionFunction) => void` | Similar to `useTransition` but allows uses where hooks are not available. |
| `react` | `act` | `(callback: () => VoidOrUndefinedOnly) => void` | Wrap any code rendering and triggering updates to your components into `act()` calls. Ensures that the behavior in your tests matches what happens in the browser more closely by ex |
| `react` | `useId` | `() => string` | — |
| `react` | `useInsertionEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | — |
| `react` | `useSyncExternalStore` | `(subscribe: (onStoreChange: () => void) => () => void, getSnapshot: () => Snapshot, getServerSnapshot?: (() => Snapshot) \| undefined) => Snapshot` | — |
| `react` | `useOptimistic` | `(passthrough: State) => [State, (action: State \| ((pendingState: State) => State)) => void]` | — |
| `react` | `use` | `(usable: Usable<T>) => T` | — |
| `react` | `useActionState` | `(action: (state: Awaited<State>) => State \| Promise<State>, initialState: Awaited<State>, permalink?: string \| undefined) => [state: Awaited<State>, dispatch: () => void, isPending: boolean]` | — |
| `react` | `cache` | `(fn: CachedFunction) => CachedFunction` | — |
| `react` | `cacheSignal` | `() => CacheSignal \| null` | — |
| `react` | `addTransitionType` | `(type: string) => void` | — |
| `react` | `captureOwnerStack` | `() => string \| null` | Warning: Only available in development builds. |
| `react` | `Fragment` | `(props: FragmentProps) => ReactNode` | Lets you group elements without a wrapper node. |
| `react` | `StrictMode` | `(props: { children?: ReactNode; }) => ReactNode` | Lets you find common bugs in your components early during development. |
| `react` | `Suspense` | `(props: SuspenseProps) => ReactNode` | Lets you display a fallback until its children have finished loading. |
| `react` | `Profiler` | `(props: ProfilerProps) => ReactNode` | Lets you measure rendering performance of a React tree programmatically. |
| `react` | `Activity` | `(props: ActivityProps) => ReactNode` | — |
| `react` | `ViewTransition` | `(props: ViewTransitionProps) => ReactNode` | Opt-in for using {@link https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API View Transitions} in React. View Transitions only trigger for async updates like {@link |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `react` | `Component` | `(props: P) => Component<P, S, SS>` | `P`, `S`, `SS`, `context`, `setState`, `forceUpdate`, `render`, `props`, `state` | — |
| `react` | `PureComponent` | `(props: P) => PureComponent<P, S, SS>` | `P`, `S`, `SS` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `react` | `Children` | `{ map<T, C>(children: C \| readonly C[], fn: (child: C, index: number) => T): C extends null \| und...` | — |
| `react` | `version` | `string` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `react` | `ElementType` | Used to retrieve the possible components which accept a given set of props. Can be passed no type parameters to get a union of all possible components and tags. Is a superset of {@ |
| `react` | `ComponentType` | Represents any user-defined component, either as a function or a class. Similar to {@link JSXElementConstructor}, but with extra properties like {@link FunctionComponent.defaultPro |
| `react` | `JSXElementConstructor` | Represents any user-defined component, either as a function or a class. Similar to {@link ComponentType}, but without extra properties like {@link FunctionComponent.defaultProps de |
| `react` | `RefObject` | Created by {@link createRef}, or {@link useRef} when passed `null`. |
| `react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_CALLBACK_REF_RETURN_VALUES` | — |
| `react` | `RefCallback` | A callback fired whenever the ref's value changes. |
| `react` | `Ref` | A union type of all possible shapes for React refs. |
| `react` | `LegacyRef` | — |
| `react` | `ElementRef` | — |
| `react` | `ComponentState` | — |
| `react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_EXPERIMENTAL_KEY_TYPES` | — |
| `react` | `Key` | A value which uniquely identifies a node among items in an array. |
| `react` | `Attributes` | — |
| `react` | `RefAttributes` | The props any component accepting refs can receive. Class components, built-in browser components (e.g. `div`) and forwardRef components can receive refs and automatically accept t |
| `react` | `ClassAttributes` | Represents the built-in attributes available to class components. |
| `react` | `ReactElement` | Represents a JSX element. Where {@link ReactNode} represents everything that can be rendered, `ReactElement` only represents JSX. |
| `react` | `ReactComponentElement` | — |
| `react` | `FunctionComponentElement` | — |
| `react` | `CElement` | — |
| `react` | `ComponentElement` | — |
| `react` | `ClassicElement` | — |
| `react` | `DOMElement` | — |
| `react` | `ReactHTMLElement` | — |
| `react` | `DetailedReactHTMLElement` | — |
| `react` | `ReactSVGElement` | — |
| `react` | `ReactPortal` | — |
| `react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_EXPERIMENTAL_REACT_NODES` | Different release channels declare additional types of ReactNode this particular release channel accepts. App or library types should never augment this interface. |
| `react` | `ReactNode` | Represents all of the things React can render. Where {@link ReactElement} only represents JSX, `ReactNode` represents everything that can be rendered. |
| `react` | `ProviderProps` | Describes the props accepted by a Context {@link Provider}. |
| `react` | `ConsumerProps` | Describes the props accepted by a Context {@link Consumer}. |
| `react` | `ExoticComponent` | An object masquerading as a component. These are created by functions like {@link forwardRef}, {@link memo}, and {@link createContext}. In order to make TypeScript work, we pretend |
| `react` | `NamedExoticComponent` | An {@link ExoticComponent} with a `displayName` property applied to it. |
| `react` | `ProviderExoticComponent` | An {@link ExoticComponent} with a `propTypes` property applied to it. |
| `react` | `ContextType` | Used to retrieve the type of a context object from a {@link Context}. |
| `react` | `Provider` | Wraps your components to specify the value of this context for all components inside. |
| `react` | `Consumer` | The old way to read context, before {@link useContext} existed. |
| `react` | `Context` | Context lets components pass information deep down without explicitly passing props. Created from {@link createContext} |
| `react` | `FragmentInstance` | The value of a ref on a `<Fragment>`. Empty by default; renderers (e.g. `react-dom`) augment this interface via `declare module "react"`. |
| `react` | `FragmentProps` | — |
| `react` | `SuspenseProps` | The props accepted by {@link Suspense}. |
| `react` | `ProfilerOnRenderCallback` | The callback passed to {@link ProfilerProps.onRender}. |
| `react` | `ProfilerProps` | The props accepted by {@link Profiler}. |
| `react` | `ReactInstance` | — |
| `react` | `ClassicComponent` | — |
| `react` | `FC` | Represents the type of a function component. Can optionally receive a type argument that represents the props the component receives. |

_Showing first 45 of 221 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`LegacyRef`** (`react`): Use `Ref` instead. String refs are no longer supported. If you're typing a library with support for React versions with string refs, use `RefAttributes<T>['ref']` instead.
- **`ElementRef`** (`react`): Use `ComponentRef<T>` instead Retrieves the type of the 'ref' prop for a given component type or tag name.
- **`ReactComponentElement`** (`react`): Marked @deprecated in declaration.
- **`FunctionComponentElement`** (`react`): Use `ReactElement<P, React.FunctionComponent<P>>`
- **`CElement`** (`react`): Use `ReactElement<P, React.ComponentClass<P>>`
- **`ComponentElement`** (`react`): Use `ReactElement<P, React.ComponentClass<P>>`
- **`ClassicElement`** (`react`): Use {@link ComponentElement} instead.
- **`DOMElement`** (`react`): Use `ReactElement<P, string>`
- **`ClassicComponent`** (`react`): Use `ClassicComponent` from `create-react-class`
- **`ClassicComponentClass`** (`react`): Use `ClassicComponentClass` from `create-react-class`
- **`PropsWithRef`** (`react`): Use `Props` directly. `PropsWithRef<Props>` is just an alias for `Props`
- **`MutableRefObject`** (`react`): Use `RefObject` instead.
- **`FormEvent`** (`react`): FormEvent doesn't actually exist. You probably meant to use {@link ChangeEvent}, {@link InputEvent}, {@link SubmitEvent}, or just {@link SyntheticEvent} instead depending on the event type.
- **`FormEventHandler`** (`react`): FormEventHandler doesn't actually exist. You probably meant to use {@link ChangeEventHandler}, {@link InputEventHandler}, {@link SubmitEventHandler}, or just {@link EventHandler} instead depending on the event type.
