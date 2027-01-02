# `framer-motion`

- **Installed Version**: `15.0.3` (`package.json` range: `^15.0.3`)
- **Dependency Type**: `dependency`
- **Description**: A simple and powerful JavaScript animation library
- **License**: `MIT`
- **Project Usage**: Imported in **21** file(s)

## Package Entrypoints & Exports

- **Main**: `dist/cjs/index.js`
- **Module (ESM)**: `dist/es/index.mjs`
- **Types**: `dist/index.d.ts`
- **Export Subpaths**: `framer-motion`, `framer-motion/debug`, `framer-motion/dom/mini`, `framer-motion/dom`, `framer-motion/client`, `framer-motion/async`, `framer-motion/async-client`, `framer-motion/m`, `framer-motion/mini`, `framer-motion/projection`, `framer-motion/remix`, `framer-motion/animate-view`, `framer-motion/package.json`
- **Peer Dependencies**: `react@^18.0.0 || ^19.0.0`, `react-dom@^18.0.0 || ^19.0.0`, `remix@^3.1.0`

## Usage in This Repository

- **Imported Subpaths**: `framer-motion`
- **Files**:
  - `src/app/(auth)/auth/forgot-password/page.tsx`
  - `src/app/(panel)/admin/settings/page.tsx`
  - `src/components/common/ScrollToTop.tsx`
  - `src/components/layout/Navbar/MobileMenu.tsx`
  - `src/components/layout/Navbar/NavbarLinks.tsx`
  - `src/components/layout/PageHeaderScroll.tsx`
  - `src/components/panels/NotificationBanner.tsx`
  - `src/components/reviewer/PdfViewer.tsx`
  - `src/components/ui/number-ticker.tsx`
  - `src/features/applications/components/BulkActionsBar.tsx`
  - `src/features/home/components/HomeCarousel.tsx`
  - `src/features/home/components/PromotionPopup.tsx`
  - `src/features/policies/components/PeerReviewClient.tsx`
  - `src/features/profile/components/ProfileDossierClient.tsx`
  - `src/features/publications/components/PublicationsRegistry.tsx`
  - `src/features/reviewer/components/ReviewerApplicationForm.tsx`
  - `src/features/submissions/components/SubmissionContainer.tsx`
  - `src/features/submissions/components/SubmissionTabs.tsx`
  - `src/features/submissions/components/form/CoAuthorsSection.tsx`
  - `src/features/submissions/components/form/ReviewerSuggestionsSection.tsx`
  - ...and 1 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/app/(auth)/auth/forgot-password/page.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/app/(panel)/admin/settings/page.tsx` | `framer-motion` | `{ motion }` |
| `src/app/(panel)/admin/settings/page.tsx` | `framer-motion` | `{ Variants }` |
| `src/components/common/ScrollToTop.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/components/layout/Navbar/MobileMenu.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/components/layout/Navbar/NavbarLinks.tsx` | `framer-motion` | `{ navigation } from './nav-data'; import { motion, AnimatePresence }` |
| `src/components/layout/PageHeaderScroll.tsx` | `framer-motion` | `{ animate }` |
| `src/components/layout/PageHeaderScroll.tsx` | `framer-motion` | `{ AnimationPlaybackControls }` |
| `src/components/panels/NotificationBanner.tsx` | `framer-motion` | `{ AnimatePresence, motion }` |
| `src/components/reviewer/PdfViewer.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/components/ui/number-ticker.tsx` | `framer-motion` | `{ useInView, useMotionValue, useSpring }` |
| `src/features/applications/components/BulkActionsBar.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/features/home/components/HomeCarousel.tsx` | `framer-motion` | `{ motion }` |
| `src/features/home/components/PromotionPopup.tsx` | `framer-motion` | `{ motion, AnimatePresence }` |
| `src/features/policies/components/PeerReviewClient.tsx` | `framer-motion` | `{ motion }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `framer-motion` | `AnimatePresence` | `(__0: PropsWithChildren<AnimatePresenceProps>) => Element \| null` | `AnimatePresence` enables the animation of components that have been removed from the tree. When adding/removing more than a single child, every child **must** be given a unique `k |
| `framer-motion` | `AnimateSharedLayout` | `(props: { children?: ReactNode; }) => ReactNode \| Promise<ReactNode>` | — |
| `framer-motion` | `DeprecatedLayoutGroupContext` | `(props: ProviderProps<string \| null>) => ReactNode` | **DEPRECATED**: Marked @deprecated in declaration. |
| `framer-motion` | `LayoutGroup` | `(props: PropsWithChildren<Props$3>) => ReactNode \| Promise<ReactNode>` | — |
| `framer-motion` | `LayoutGroupContext` | `(props: ProviderProps<LayoutGroupContextProps>) => ReactNode` | — |
| `framer-motion` | `LazyMotion` | `(__0: LazyProps) => Element` | Used in conjunction with the `m` component to reduce bundle size. `m` is a version of the `motion` component that only loads functionality critical for the initial render. `LazyMot |
| `framer-motion` | `MotionConfig` | `(__0: MotionConfigProps) => Element` | `MotionConfig` is used to set configuration options for all children `motion` components. ```jsx import { motion, MotionConfig } from "framer-motion" export function App() { return |
| `framer-motion` | `MotionConfigContext` | `(props: ProviderProps<MotionConfigContext>) => ReactNode` | — |
| `framer-motion` | `MotionContext` | `(props: ProviderProps<MotionContextProps<unknown>>) => ReactNode` | — |
| `framer-motion` | `PopChild` | `(__0: Props$4) => Element` | — |
| `framer-motion` | `PresenceChild` | `(__0: PresenceChildProps) => Element` | — |
| `framer-motion` | `PresenceContext` | `(props: ProviderProps<any>) => ReactNode` | PresenceContext as apps import it. A component that provides it stands in for AnimatePresence, so the feature that runs `exit` animations loads with it, as it does with AnimatePres |
| `framer-motion` | `SwitchLayoutGroupContext` | `(props: ProviderProps<SwitchLayoutGroupContext>) => ReactNode` | Internal, exported only for usage in Framer |
| `framer-motion` | `animate` | `(sequence: AnimationSequence, options?: Omit<TimelineOptions, "scope"> \| undefined) => Timeline` | — |
| `framer-motion` | `animateMini` | `(elementOrSelector: ElementOrSelector, keyframes: DOMKeyframesDefinition, options?: any) => AnimationPlaybackControlsWithThen` | — |
| `framer-motion` | `animationControls` | `() => LegacyAnimationControls` | — |
| `framer-motion` | `correctParentTransform` | `(parentRef: RefObject<HTMLElement \| null>) => TransformPoint` | Creates a `transformPagePoint` function that corrects pointer coordinates for a parent container with CSS transforms (rotation, scale, skew). When dragging elements inside a transf |
| `framer-motion` | `createScopedAnimate` | `(options?: ScopedAnimateOptions \| undefined) => { (sequence: AnimationSequence, options?: Omit<TimelineOptions, "scope"> \| un...` | Creates an animation function that is optionally scoped to a specific element. |
| `framer-motion` | `disableInstantTransitions` | `() => void` | — |
| `framer-motion` | `filterProps` | `(props: MotionProps, isDom: boolean, forwardMotionProps: boolean, isValidProp?: IsValidProp \| undefined) => MotionProps` | — |
| `framer-motion` | `inView` | `(elementOrSelector: ElementOrSelector, onStart: (element: Element, entry: IntersectionObserverEntry) => void \| ViewChangeHandler, __2?: InViewOptions \| undefined) => VoidFunction` | — |
| `framer-motion` | `isMotionComponent` | `(component: string \| ComponentType<{}>) => boolean` | Checks if a component is a `motion` component. |
| `framer-motion` | `isValidMotionProp` | `(key: string) => boolean` | Check whether a prop name is a valid `MotionProp` key. |
| `framer-motion` | `m` | `(Component: string \| TagName \| ComponentType<Props>, __1?: MotionComponentOptions \| undefined, preloadedFeatures?: FeaturePackages \| undefined, createVisualElement?: CreateVisualElement<Props, TagName> \| undefined, useFeatures?: UseFeatures \| undefined) => MotionComponent<TagName, Props>` | — |
| `framer-motion` | `makeUseVisualState` | `(config: UseVisualStateConfig<RS>) => UseVisualState<I, RS>` | — |
| `framer-motion` | `motion` | `(Component: string \| TagName \| ComponentType<Props>, __1?: MotionComponentOptions \| undefined, preloadedFeatures?: FeaturePackages \| undefined, createVisualElement?: CreateVisualElement<Props, TagName> \| undefined, useFeatures?: UseFeatures \| undefined) => MotionComponent<TagName, Props>` | — |
| `framer-motion` | `scroll` | `(onScroll: any, __1?: ScrollOptions \| undefined) => VoidFunction` | — |
| `framer-motion` | `scrollInfo` | `(onScroll: OnScrollInfo, __1?: ScrollInfoOptions \| undefined) => VoidFunction` | — |
| `framer-motion` | `startOptimizedAppearAnimation` | `(element: HTMLElement, name: string, keyframes: string[] \| number[], options: ValueAnimationTransition<string \| number>, onReady?: ((animation: Animation) => void) \| undefined) => void` | — |
| `framer-motion` | `transformViewBoxPoint` | `(svgRef: RefObject<SVGSVGElement \| null>) => TransformPoint` | Creates a `transformPagePoint` function that accounts for SVG viewBox scaling. When dragging SVG elements inside an SVG with a viewBox that differs from the rendered dimensions (e. |
| `framer-motion` | `unwrapMotionComponent` | `(component: string \| ComponentType<{}>) => string \| ComponentType<{}> \| undefined` | Unwraps a `motion` component and returns either a string for `motion.div` or the React component for `motion(Component)`. If the component is not a `motion` component it returns un |
| `framer-motion` | `useAnimate` | `() => [AnimationScope<T>, { (sequence: AnimationSequence, options?: Omit<TimelineOp...` | — |
| `framer-motion` | `useAnimateMini` | `() => [AnimationScope<T>, (elementOrSelector: motion_dom.ElementOrSelector, keyfram...` | — |
| `framer-motion` | `useAnimation` | `() => LegacyAnimationControls` | — |
| `framer-motion` | `useAnimationControls` | `() => LegacyAnimationControls` | Creates `LegacyAnimationControls`, which can be used to manually start, stop and sequence animations on one or more components. The returned `LegacyAnimationControls` should be pas |
| `framer-motion` | `useAnimationFrame` | `(callback: FrameCallback) => void` | — |
| `framer-motion` | `useComposedRefs` | `(...refs: PossibleRef<T>[]) => (instance: T \| null) => void \| (() => VoidOrUndefinedOnly)` | A custom hook that composes multiple refs Accepts callback refs and RefObject(s) |
| `framer-motion` | `useCycle` | `(...items: T[]) => CycleState<T>` | Cycles through a series of visual properties. Can be used to toggle between or cycle through animations. It works similar to `useState` in React. It is provided an initial array of |
| `framer-motion` | `useDeprecatedAnimatedState` | `(initialState: any) => any[]` | This is not an officially supported API and may be removed on any version. |
| `framer-motion` | `useDeprecatedInvertedScale` | `(scale?: Partial<ScaleMotionValues> \| undefined) => ScaleMotionValues` | **DEPRECATED**: Marked @deprecated in declaration. |
| `framer-motion` | `useDomEvent` | `(ref: RefObject<EventTarget \| null>, eventName: string, handler?: EventListener \| undefined, options?: AddEventListenerOptions \| undefined) => void` | Attaches an event listener directly to the provided DOM element. Bypassing React's event system can be desirable, for instance when attaching non-passive event handlers. ```jsx con |
| `framer-motion` | `useDragControls` | `() => DragControls` | Usually, dragging is initiated by pressing down on a `motion` component with a `drag` prop and moving it. For some use-cases, for instance clicking at an arbitrary point on a video |
| `framer-motion` | `useElementScroll` | `(ref: RefObject<HTMLElement \| null>) => { scrollX: motion_dom.MotionValue<number>; scrollY: motion_dom.MotionValue<nu...` | **DEPRECATED**: useElementScroll is deprecated. Convert to useScroll({ container: ref }) |
| `framer-motion` | `useFollowValue` | `(source: MotionValue<string>, options?: any) => MotionValue<string>` | Creates a `MotionValue` that, when `set`, will use the specified animation transition to animate to its new state. Unlike `useSpring` which is limited to spring animations, `useFol |
| `framer-motion` | `useForceUpdate` | `() => [VoidFunction, number]` | — |
| `framer-motion` | `useInView` | `(ref: RefObject<Element \| null>, __1?: UseInViewOptions \| undefined) => boolean` | — |
| `framer-motion` | `useInstantLayoutTransition` | `() => (cb?: (() => void) \| undefined) => void` | — |
| `framer-motion` | `useInstantTransition` | `() => (callback: () => void) => void` | — |
| `framer-motion` | `useIsPresent` | `() => boolean` | Similar to `usePresence`, except `useIsPresent` simply returns whether or not the component is present. There is no `safeToRemove` function. ```jsx import { useIsPresent } from "fr |
| `framer-motion` | `useIsomorphicLayoutEffect` | `(effect: EffectCallback, deps?: DependencyList \| undefined) => void` | — |
| `framer-motion` | `useMotionTemplate` | `(fragments: TemplateStringsArray, ...values: any[]) => MotionValue<string>` | Combine multiple motion values into a new one using a string template literal. ```jsx import { motion, useSpring, useMotionValue, useMotionTemplate } from "framer-motion" function  |
| `framer-motion` | `useMotionValue` | `(initial: T) => MotionValue<T>` | Creates a `MotionValue` to track the state and velocity of a value. Usually, these are created automatically. For advanced use-cases, like use with `useTransform`, you can create ` |
| `framer-motion` | `useMotionValueEvent` | `(value: MotionValue<V>, event: EventName, callback: MotionValueEventCallbacks<V>) => void` | — |
| `framer-motion` | `usePageInView` | `() => boolean` | — |
| `framer-motion` | `usePresence` | `(subscribe?: boolean \| undefined) => AlwaysPresent \| Present \| NotPresent` | When a component is the child of `AnimatePresence`, it can use `usePresence` to access information about whether it's still present in the React tree. ```jsx import { usePresence } |
| `framer-motion` | `usePresenceData` | `() => any` | — |
| `framer-motion` | `useReducedMotion` | `() => boolean \| null` | A hook that returns `true` if we should be using reduced motion based on the current device's Reduced Motion setting. This can be used to implement changes to your UI based on Redu |
| `framer-motion` | `useReducedMotionConfig` | `() => boolean \| null` | — |
| `framer-motion` | `useResetProjection` | `() => () => void` | — |
| `framer-motion` | `useScopeMotion` | `(ref: RefObject<Element \| null> \| null \| undefined, setup: ScopeSetup, __2?: UseScopeMotionOptions \| undefined) => RefObject<any>` | Run `setup` in a `scopeMotion()` scope rooted at `ref`, so selectors resolve inside it. The scope is cancelled on unmount, or when `deps` change, which stops everything started in  |

_Showing first 60 of 580 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `framer-motion` | `DragControls` | `() => DragControls` | `componentControls`, `start`, `cancel`, `stop` | Can manually trigger a drag gesture on one or more `drag`-enabled `motion` components. ```jsx const dragControls = useDragControls() function startDrag(event) { dragControls.start( |
| `framer-motion` | `Timeline` | `(items?: TimelineItem[] \| undefined, options?: TimelineOptions \| undefined, animations?: AnimationPlaybackControlsWithThen[] \| undefined) => Timeline` | `options`, `finished`, `entries`, `group`, `clock`, `clockAnimation`, `repeatIndex`, `prevTime`, `markers`, `labels`, `totalDuration`, `isDirty`, `isPaused`, `isDone`, `isRebuilding` | A sequence that can be changed after it's created. Segments, labels, callbacks, pauses and other timelines can be added, moved and removed at any point, including while it plays. C |
| `framer-motion` | `WillChangeMotionValue` | `() => WillChangeMotionValue` | `isEnabled`, `add`, `update` | — |
| `framer-motion/dom` | `Timeline` | `(items?: TimelineItem[] \| undefined, options?: TimelineOptions \| undefined, animations?: AnimationPlaybackControlsWithThen[] \| undefined) => Timeline` | `options`, `finished`, `entries`, `group`, `clock`, `clockAnimation`, `repeatIndex`, `prevTime`, `markers`, `labels`, `totalDuration`, `isDirty`, `isPaused`, `isDone`, `isRebuilding` | A sequence that can be changed after it's created. Segments, labels, callbacks, pauses and other timelines can be added, moved and removed at any point, including while it plays. C |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `framer-motion` | `animations` | `FeaturePackages` | — |
| `framer-motion` | `domAnimation` | `FeatureBundle` | — |
| `framer-motion` | `domDrag` | `FeatureBundle` | Animations, gestures, pan and drag — without the layout projection system. Use `domMax` when combining `drag` with `layout`, `layoutId`, `layoutScroll`, or `Reorder`. |
| `framer-motion` | `domLayout` | `FeatureBundle` | Animations, gestures and layout animations — without drag or pan. |
| `framer-motion` | `domMax` | `FeatureBundle` | — |
| `framer-motion` | `domMin` | `FeatureBundle` | — |
| `framer-motion` | `isBrowser` | `boolean` | — |
| `framer-motion` | `pinchFeatures` | `FeatureBundle` | The `pinch` prop. Not part of `motion` components or the `domMax` bundle, so load it on its own or alongside them: ```jsx <LazyMotion features={pinchFeatures}> <LazyMotion features |
| `framer-motion/remix` | `Reorder` | `ReorderComponents` | Drag, or grab with Space and move with the arrow keys, to reorder a list, with the same props as React's `Reorder`: ```tsx <Reorder.Group values={items} onReorder={(next) => { item |
| `framer-motion/remix` | `motion` | `any` | Animate elements with Motion in Remix 3, with the same props as React's `<motion.div>`: ```tsx <motion.ul initial="hidden" animate="visible" variants={list}> {items.map((item) => ( |
| `framer-motion/remix` | `scopeMotion` | `remix_component.MixinFactory<HTMLElement, [setup: ScopeSetup, options?: any], remix_component.Ele...` | The `mix` form of vanilla `scopeMotion()`: run `setup` in a scope rooted at this element, so selectors resolve inside it. Everything it starts is cancelled, and inline styles resto |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `framer-motion` | `AbsoluteKeyframe` | — |
| `framer-motion` | `AnimatePresenceProps` | — |
| `framer-motion` | `AnimationSequence` | — |
| `framer-motion` | `AnimationType` | — |
| `framer-motion` | `At` | — |
| `framer-motion` | `CreateVisualElement` | — |
| `framer-motion` | `Cycle` | — |
| `framer-motion` | `CycleState` | — |
| `framer-motion` | `DOMMotionComponents` | — |
| `framer-motion` | `DOMSegment` | — |
| `framer-motion` | `DOMSegmentWithTransition` | — |
| `framer-motion` | `FeatureBundle` | — |
| `framer-motion` | `FeatureDefinition` | — |
| `framer-motion` | `FeatureDefinitions` | — |
| `framer-motion` | `FeaturePackage` | — |
| `framer-motion` | `FeaturePackages` | — |
| `framer-motion` | `ForwardRefComponent` | — |
| `framer-motion` | `FunctionSegment` | — |
| `framer-motion` | `HTMLElements` | — |
| `framer-motion` | `HTMLMotionProps` | — |
| `framer-motion` | `HydratedFeatureDefinition` | — |
| `framer-motion` | `HydratedFeatureDefinitions` | — |
| `framer-motion` | `LazyFeatureBundle` | — |
| `framer-motion` | `LazyProps` | — |
| `framer-motion` | `MotionConfigProps` | — |
| `framer-motion` | `MotionProps` | Props for `motion` components. |
| `framer-motion` | `MotionStyle` | — |
| `framer-motion` | `MotionTransform` | — |
| `framer-motion` | `MotionValueSegment` | — |
| `framer-motion` | `MotionValueSegmentWithTransition` | — |
| `framer-motion` | `NestedSequence` | A sequence placed inside another sequence. Numeric `at` values inside it are relative to where it starts. |
| `framer-motion` | `ObjectSegment` | — |
| `framer-motion` | `ObjectSegmentWithTransition` | — |
| `framer-motion` | `ObjectTarget` | Known keys of the object are suggested, but any key is accepted so effects registered via `animate.addEffect()` can expose shorthands like `rotateY` or `"params.time"` on subjects  |
| `framer-motion` | `ResolveKeyframes` | — |
| `framer-motion` | `ResolvedAnimationDefinition` | — |
| `framer-motion` | `ResolvedAnimationDefinitions` | — |
| `framer-motion` | `SVGAttributesAsMotionValues` | Blanket-accept any SVG attribute as a `MotionValue` |
| `framer-motion` | `SVGMotionProps` | — |
| `framer-motion` | `ScrapeMotionValuesFromProps` | — |
| `framer-motion` | `ScrollMotionValues` | — |
| `framer-motion` | `Segment` | — |
| `framer-motion` | `SegmentTransitionOptions` | — |
| `framer-motion` | `SegmentValueTransitionOptions` | — |
| `framer-motion` | `SequenceInfo` | Filled by createAnimationsFromSequence with the resolved total duration and label times, in seconds. |

_Showing first 45 of 100 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`DeprecatedLayoutGroupContext`** (`framer-motion`): Marked @deprecated in declaration.
- **`useDeprecatedInvertedScale`** (`framer-motion`): Marked @deprecated in declaration.
- **`useElementScroll`** (`framer-motion`): useElementScroll is deprecated. Convert to useScroll({ container: ref })
- **`useViewportScroll`** (`framer-motion`): useViewportScroll is deprecated. Convert to useScroll()
