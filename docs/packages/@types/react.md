# `@types/react`

- **Installed Version**: `19.3.0` (`package.json` range: `19.3.3`)
- **Dependency Type**: `devDependency`
- **Description**: TypeScript definitions for react
- **License**: `MIT`
- **Homepage**: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Types**: `index.d.ts`
- **Export Subpaths**: `@types/react`, `@types/react/canary`, `@types/react/compiler-runtime`, `@types/react/experimental`, `@types/react/jsx-runtime`, `@types/react/jsx-dev-runtime`, `@types/react/package.json`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@types/react` | `createElement` | `(type: "input", props?: (InputHTMLAttributes<HTMLInputElement> & ClassAttributes<HTMLInputElement>) \| null \| un..., ...children: ReactNode[]) => DetailedReactHTMLElement<InputHTMLAttributes<HTMLInputElement>, HTMLInputElem...` | — |
| `@types/react` | `cloneElement` | `(element: DetailedReactHTMLElement<P, T>, props?: P \| undefined, ...children: ReactNode[]) => DetailedReactHTMLElement<P, T>` | — |
| `@types/react` | `createContext` | `(defaultValue: T) => Context<T>` | Lets you create a {@link Context} that components can provide or read. |
| `@types/react` | `isValidElement` | `(object: {} \| null \| undefined) => boolean` | — |
| `@types/react` | `createRef` | `() => RefObject<T \| null>` | — |
| `@types/react` | `forwardRef` | `(render: ForwardRefRenderFunction<T, PropsWithoutRef<P>>) => ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>>` | Lets your component expose a DOM node to a parent component using a ref. |
| `@types/react` | `memo` | `(Component: FunctionComponent<P>, propsAreEqual?: ((prevProps: Readonly<P>, nextProps: Readonly<P>) => boolean) \| undefined) => NamedExoticComponent<P>` | Lets you skip re-rendering a component when its props are unchanged. |
| `@types/react` | `lazy` | `(load: () => Promise<{ default: T; }>) => LazyExoticComponent<T>` | Lets you defer loading a component’s code until it is rendered for the first time. |
| `@types/react` | `useContext` | `(context: Context<T>) => T` | Accepts a context object (the value returned from `React.createContext`) and returns the current context value, as given by the nearest context provider for the given context. |
| `@types/react` | `useState` | `(initialState: S \| (() => S)) => [S, Dispatch<SetStateAction<S>>]` | Returns a stateful value, and a function to update it. |
| `@types/react` | `useReducer` | `(reducer: (prevState: S, ...args: A) => S, initialState: S) => [S, ActionDispatch<A>]` | An alternative to `useState`. `useReducer` is usually preferable to `useState` when you have complex state logic that involves multiple sub-values. It also lets you optimize perfor |
| `@types/react` | `useRef` | `(initialValue: T) => RefObject<T>` | `useRef` returns a mutable ref object whose `.current` property is initialized to the passed argument (`initialValue`). The returned object will persist for the full lifetime of th |
| `@types/react` | `useLayoutEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | The signature is identical to `useEffect`, but it fires synchronously after all DOM mutations. Use this to read layout from the DOM and synchronously re-render. Updates scheduled i |
| `@types/react` | `useEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | Accepts a function that contains imperative, possibly effectful code. |
| `@types/react` | `useEffectEvent` | `(callback: T) => T` | — |
| `@types/react` | `useImperativeHandle` | `(ref: Ref<T> \| undefined, init: () => R, deps?: DependencyList \| undefined) => void` | `useImperativeHandle` customizes the instance value that is exposed to parent components when using `ref`. As always, imperative code using refs should be avoided in most cases. |
| `@types/react` | `useCallback` | `(callback: T, deps: DependencyList) => T` | `useCallback` will return a memoized version of the callback that only changes if one of the `inputs` has changed. |
| `@types/react` | `useMemo` | `(factory: () => T, deps: DependencyList) => T` | `useMemo` will only recompute the memoized value when one of the `deps` has changed. |
| `@types/react` | `useDebugValue` | `(value: T, format?: ((value: T) => any) \| undefined) => void` | `useDebugValue` can be used to display a label for custom hooks in React DevTools. NOTE: We don’t recommend adding debug values to every custom hook. It’s most valuable for custom  |
| `@types/react` | `useDeferredValue` | `(value: T, initialValue?: T \| undefined) => T` | Returns a deferred version of the value that may “lag behind” it. This is commonly used to keep the interface responsive when you have something that renders immediately based on u |
| `@types/react` | `useTransition` | `() => [boolean, TransitionStartFunction]` | Allows components to avoid undesirable loading states by waiting for content to load before transitioning to the next screen. It also allows components to defer slower, data fetchi |
| `@types/react` | `startTransition` | `(scope: TransitionFunction) => void` | Similar to `useTransition` but allows uses where hooks are not available. |
| `@types/react` | `act` | `(callback: () => VoidOrUndefinedOnly) => void` | Wrap any code rendering and triggering updates to your components into `act()` calls. Ensures that the behavior in your tests matches what happens in the browser more closely by ex |
| `@types/react` | `useId` | `() => string` | — |
| `@types/react` | `useInsertionEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | — |
| `@types/react` | `useSyncExternalStore` | `(subscribe: (onStoreChange: () => void) => () => void, getSnapshot: () => Snapshot, getServerSnapshot?: (() => Snapshot) \| undefined) => Snapshot` | — |
| `@types/react` | `useOptimistic` | `(passthrough: State) => [State, (action: State \| ((pendingState: State) => State)) => void]` | — |
| `@types/react` | `use` | `(usable: Usable<T>) => T` | — |
| `@types/react` | `useActionState` | `(action: (state: Awaited<State>) => State \| Promise<State>, initialState: Awaited<State>, permalink?: string \| undefined) => [state: Awaited<State>, dispatch: () => void, isPending: boolean]` | — |
| `@types/react` | `cache` | `(fn: CachedFunction) => CachedFunction` | — |
| `@types/react` | `cacheSignal` | `() => CacheSignal \| null` | — |
| `@types/react` | `addTransitionType` | `(type: string) => void` | — |
| `@types/react` | `captureOwnerStack` | `() => string \| null` | Warning: Only available in development builds. |
| `@types/react` | `Fragment` | `(props: FragmentProps) => ReactNode` | Lets you group elements without a wrapper node. |
| `@types/react` | `StrictMode` | `(props: { children?: ReactNode; }) => ReactNode` | Lets you find common bugs in your components early during development. |
| `@types/react` | `Suspense` | `(props: SuspenseProps) => ReactNode` | Lets you display a fallback until its children have finished loading. |
| `@types/react` | `Profiler` | `(props: ProfilerProps) => ReactNode` | Lets you measure rendering performance of a React tree programmatically. |
| `@types/react` | `Activity` | `(props: ActivityProps) => ReactNode` | — |
| `@types/react` | `ViewTransition` | `(props: ViewTransitionProps) => ReactNode` | Opt-in for using {@link https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API View Transitions} in React. View Transitions only trigger for async updates like {@link |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@types/react` | `Component` | `(props: P) => Component<P, S, SS>` | `P`, `S`, `SS`, `context`, `setState`, `forceUpdate`, `render`, `props`, `state` | — |
| `@types/react` | `PureComponent` | `(props: P) => PureComponent<P, S, SS>` | `P`, `S`, `SS` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `@types/react` | `Children` | `{ map<T, C>(children: C \| readonly C[], fn: (child: C, index: number) => T): C extends null \| und...` | — |
| `@types/react` | `version` | `string` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@types/react` | `ElementType` | Used to retrieve the possible components which accept a given set of props. Can be passed no type parameters to get a union of all possible components and tags. Is a superset of {@ |
| `@types/react` | `ComponentType` | Represents any user-defined component, either as a function or a class. Similar to {@link JSXElementConstructor}, but with extra properties like {@link FunctionComponent.defaultPro |
| `@types/react` | `JSXElementConstructor` | Represents any user-defined component, either as a function or a class. Similar to {@link ComponentType}, but without extra properties like {@link FunctionComponent.defaultProps de |
| `@types/react` | `RefObject` | Created by {@link createRef}, or {@link useRef} when passed `null`. |
| `@types/react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_CALLBACK_REF_RETURN_VALUES` | — |
| `@types/react` | `RefCallback` | A callback fired whenever the ref's value changes. |
| `@types/react` | `Ref` | A union type of all possible shapes for React refs. |
| `@types/react` | `LegacyRef` | — |
| `@types/react` | `ElementRef` | — |
| `@types/react` | `ComponentState` | — |
| `@types/react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_EXPERIMENTAL_KEY_TYPES` | — |
| `@types/react` | `Key` | A value which uniquely identifies a node among items in an array. |
| `@types/react` | `Attributes` | — |
| `@types/react` | `RefAttributes` | The props any component accepting refs can receive. Class components, built-in browser components (e.g. `div`) and forwardRef components can receive refs and automatically accept t |
| `@types/react` | `ClassAttributes` | Represents the built-in attributes available to class components. |
| `@types/react` | `ReactElement` | Represents a JSX element. Where {@link ReactNode} represents everything that can be rendered, `ReactElement` only represents JSX. |
| `@types/react` | `ReactComponentElement` | — |
| `@types/react` | `FunctionComponentElement` | — |
| `@types/react` | `CElement` | — |
| `@types/react` | `ComponentElement` | — |
| `@types/react` | `ClassicElement` | — |
| `@types/react` | `DOMElement` | — |
| `@types/react` | `ReactHTMLElement` | — |
| `@types/react` | `DetailedReactHTMLElement` | — |
| `@types/react` | `ReactSVGElement` | — |
| `@types/react` | `ReactPortal` | — |
| `@types/react` | `DO_NOT_USE_OR_YOU_WILL_BE_FIRED_EXPERIMENTAL_REACT_NODES` | Different release channels declare additional types of ReactNode this particular release channel accepts. App or library types should never augment this interface. |
| `@types/react` | `ReactNode` | Represents all of the things React can render. Where {@link ReactElement} only represents JSX, `ReactNode` represents everything that can be rendered. |
| `@types/react` | `ProviderProps` | Describes the props accepted by a Context {@link Provider}. |
| `@types/react` | `ConsumerProps` | Describes the props accepted by a Context {@link Consumer}. |
| `@types/react` | `ExoticComponent` | An object masquerading as a component. These are created by functions like {@link forwardRef}, {@link memo}, and {@link createContext}. In order to make TypeScript work, we pretend |
| `@types/react` | `NamedExoticComponent` | An {@link ExoticComponent} with a `displayName` property applied to it. |
| `@types/react` | `ProviderExoticComponent` | An {@link ExoticComponent} with a `propTypes` property applied to it. |
| `@types/react` | `ContextType` | Used to retrieve the type of a context object from a {@link Context}. |
| `@types/react` | `Provider` | Wraps your components to specify the value of this context for all components inside. |
| `@types/react` | `Consumer` | The old way to read context, before {@link useContext} existed. |
| `@types/react` | `Context` | Context lets components pass information deep down without explicitly passing props. Created from {@link createContext} |
| `@types/react` | `FragmentInstance` | The value of a ref on a `<Fragment>`. Empty by default; renderers (e.g. `react-dom`) augment this interface via `declare module "react"`. |
| `@types/react` | `FragmentProps` | — |
| `@types/react` | `SuspenseProps` | The props accepted by {@link Suspense}. |
| `@types/react` | `ProfilerOnRenderCallback` | The callback passed to {@link ProfilerProps.onRender}. |
| `@types/react` | `ProfilerProps` | The props accepted by {@link Profiler}. |
| `@types/react` | `ReactInstance` | — |
| `@types/react` | `ClassicComponent` | — |
| `@types/react` | `FC` | Represents the type of a function component. Can optionally receive a type argument that represents the props the component receives. |

_Showing first 45 of 221 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`LegacyRef`** (`@types/react`): Use `Ref` instead. String refs are no longer supported. If you're typing a library with support for React versions with string refs, use `RefAttributes<T>['ref']` instead.
- **`ElementRef`** (`@types/react`): Use `ComponentRef<T>` instead Retrieves the type of the 'ref' prop for a given component type or tag name.
- **`ReactComponentElement`** (`@types/react`): Marked @deprecated in declaration.
- **`FunctionComponentElement`** (`@types/react`): Use `ReactElement<P, React.FunctionComponent<P>>`
- **`CElement`** (`@types/react`): Use `ReactElement<P, React.ComponentClass<P>>`
- **`ComponentElement`** (`@types/react`): Use `ReactElement<P, React.ComponentClass<P>>`
- **`ClassicElement`** (`@types/react`): Use {@link ComponentElement} instead.
- **`DOMElement`** (`@types/react`): Use `ReactElement<P, string>`
- **`ClassicComponent`** (`@types/react`): Use `ClassicComponent` from `create-react-class`
- **`ClassicComponentClass`** (`@types/react`): Use `ClassicComponentClass` from `create-react-class`
- **`PropsWithRef`** (`@types/react`): Use `Props` directly. `PropsWithRef<Props>` is just an alias for `Props`
- **`MutableRefObject`** (`@types/react`): Use `RefObject` instead.
- **`FormEvent`** (`@types/react`): FormEvent doesn't actually exist. You probably meant to use {@link ChangeEvent}, {@link InputEvent}, {@link SubmitEvent}, or just {@link SyntheticEvent} instead depending on the event type.
- **`FormEventHandler`** (`@types/react`): FormEventHandler doesn't actually exist. You probably meant to use {@link ChangeEventHandler}, {@link InputEventHandler}, {@link SubmitEventHandler}, or just {@link EventHandler} instead depending on the event type.
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `Ref` instead. String refs are no longer supported. * If you're typing a library with support for React versions with string refs, use `RefAttributes<T>['ref']` instead. */
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `ComponentRef<T>` instead * * Retrieves the type of the 'ref' prop for a given component type or tag name.
- **`(declaration)`** (`index.d.ts`): * @deprecated */ interface ReactComponentElement<
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `ReactElement<P, React.FunctionComponent<P>>` */ interface FunctionComponentElement<P> extends ReactElement<P, FunctionComponent<P>> {
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `element.props.ref` instead. */ ref?: ("ref" extends keyof P ? P extends { ref?: infer R \| undefined } ? R : never : never) \| undefined;
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `ReactElement<P, React.ComponentClass<P>>` */ type CElement<P, T extends Component<P, ComponentState>> = ComponentElement<P, T>;
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `ReactElement<P, React.ComponentClass<P>>` */ interface ComponentElement<P, T extends Component<P, ComponentState>> extends ReactElement<P, ComponentClass<P>> {
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `element.props.ref` instead. */ ref?: Ref<T> \| undefined;
- **`(declaration)`** (`index.d.ts`): * @deprecated Use {@link ComponentElement} instead. */ type ClassicElement<P> = CElement<P, ClassicComponent<P, ComponentState>>;
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `ReactElement<P, string>` */ interface DOMElement<P extends HTMLAttributes<T> \| SVGAttributes<T>, T extends Element>
- **`(declaration)`** (`index.d.ts`): * @deprecated Use `element.props.ref` instead. */ ref: Ref<T>;
