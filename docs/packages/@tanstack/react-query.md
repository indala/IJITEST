# `@tanstack/react-query`

- **Installed Version**: `5.108.9` (`package.json` range: `^5.108.9`)
- **Dependency Type**: `dependency`
- **Description**: Hooks for managing, caching and syncing asynchronous and remote data in React
- **License**: `MIT`
- **Homepage**: https://tanstack.com/query
- **Project Usage**: Imported in **33** file(s)

## Package Entrypoints & Exports

- **Main**: `build/legacy/index.cjs`
- **Module (ESM)**: `build/legacy/index.js`
- **Types**: `build/legacy/index.d.ts`
- **Export Subpaths**: `@tanstack/react-query`, `@tanstack/react-query/package.json`
- **Peer Dependencies**: `@types/react@^18 || ^19`, `react@^18 || ^19`

## Usage in This Repository

- **Imported Subpaths**: `@tanstack/react-query`
- **Files**:
  - `src/app/(panel)/PanelShell.tsx`
  - `src/app/(panel)/admin/settings/page.tsx`
  - `src/app/(panel)/admin/users/page.tsx`
  - `src/components/admin/PurgeCacheButton.tsx`
  - `src/features/applications/components/ApplicationDetailReview.tsx`
  - `src/features/applications/components/ApplicationsRegistry.tsx`
  - `src/features/applications/hooks/use-applications.ts`
  - `src/features/applications/queries/application.options.ts`
  - `src/features/messages/components/MessagesTabContainer.tsx`
  - `src/features/messages/hooks/use-messages.ts`
  - `src/features/messages/queries/message.mutations.ts`
  - `src/features/messages/queries/message.options.ts`
  - `src/features/notifications/components/NotificationCenter.tsx`
  - `src/features/payments/hooks/use-payments.ts`
  - `src/features/payments/queries/payment.mutations.ts`
  - `src/features/payments/queries/payment.options.ts`
  - `src/features/public/hooks/use-public.ts`
  - `src/features/public/queries/public.options.ts`
  - `src/features/publications/components/PublicationsRegistry.tsx`
  - `src/features/publications/hooks/use-publications.ts`
  - ...and 13 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/app/(panel)/admin/settings/page.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/app/(panel)/admin/users/page.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/app/(panel)/PanelShell.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/components/admin/PurgeCacheButton.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/features/applications/components/ApplicationDetailReview.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/features/applications/components/ApplicationsRegistry.tsx` | `@tanstack/react-query` | `{ useQueryClient }` |
| `src/features/applications/hooks/use-applications.ts` | `@tanstack/react-query` | `{ useQuery }` |
| `src/features/applications/queries/application.options.ts` | `@tanstack/react-query` | `{ queryOptions }` |
| `src/features/messages/components/MessagesTabContainer.tsx` | `@tanstack/react-query` | `{ useQuery }` |
| `src/features/messages/hooks/use-messages.ts` | `@tanstack/react-query` | `{ useMutation, useQuery, useQueryClient }` |
| `src/features/messages/queries/message.mutations.ts` | `@tanstack/react-query` | `{ mutationOptions, type QueryClient }` |
| `src/features/messages/queries/message.options.ts` | `@tanstack/react-query` | `{ queryOptions }` |
| `src/features/notifications/components/NotificationCenter.tsx` | `@tanstack/react-query` | `{ useQuery }` |
| `src/features/payments/hooks/use-payments.ts` | `@tanstack/react-query` | `{ useMutation, useQuery, useQueryClient }` |
| `src/features/payments/queries/payment.mutations.ts` | `@tanstack/react-query` | `{ mutationOptions, type QueryClient }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@tanstack/react-query` | `HydrationBoundary` | `(__0: HydrationBoundaryProps) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | `HydrationBoundary` adds a previously dehydrated state into the `queryClient` that would be returned by `useQueryClient()`. If the client already contains data, the new queries wil |
| `@tanstack/react-query` | `IsRestoringProvider` | `(props: ProviderProps<boolean>) => ReactNode` | The Provider that `PersistQueryClientProvider` uses to signal whether a persisted client is currently being restored, read by `useIsRestoring`. |
| `@tanstack/react-query` | `QueryClientContext` | `(props: ProviderProps<any>) => ReactNode` | The context that `useQueryClient` reads from. `QueryClientProvider` is the normal way to set it. |
| `@tanstack/react-query` | `QueryClientProvider` | `(__0: QueryClientProviderProps) => Element` | Use the `QueryClientProvider` component to connect and provide a `QueryClient` to your application. Also calls `client.mount()`/`client.unmount()` as this component mounts/unmounts |
| `@tanstack/react-query` | `QueryErrorResetBoundary` | `(__0: QueryErrorResetBoundaryProps) => Element` | When using `suspense` or `throwOnError` in your queries, you need a way to let queries know that you want to try again when re-rendering after some error occurred. With the `QueryE |
| `@tanstack/react-query` | `infiniteQueryOptions` | `(options: DefinedInitialDataInfiniteOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>) => any` | You can generally pass everything to `infiniteQueryOptions` that you can also pass to `useInfiniteQuery`. These options can be shared across hooks and imperative APIs such as `quer |
| `@tanstack/react-query` | `mutationOptions` | `(options: WithRequired<UseMutationOptions<TData, TError, TVariables, TOnMutateResult>, "mutationK...) => WithRequired<UseMutationOptions<TData, TError, TVariables, TOnMutateResult>, ...` | You can generally pass everything to `mutationOptions` that you can also pass to `useMutation`. A `mutationKey` is required on this overload so the mutation can be looked up later, |
| `@tanstack/react-query` | `queryOptions` | `(options: DefinedInitialDataOptions<TQueryFnData, TError, TData, TQueryKey>) => any` | You can generally pass everything to `queryOptions` that you can also pass to `useQuery`. These options can be shared across hooks and imperative APIs such as `queryClient.query`.  |
| `@tanstack/react-query` | `useInfiniteQuery` | `(options: DefinedInitialDataInfiniteOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>, queryClient?: any) => DefinedInfiniteQueryObserverResult<TData, TError>` | The options for `useInfiniteQuery` are identical to `useQuery`, with the addition of `initialPageParam`, `getNextPageParam`, `getPreviousPageParam`, and `maxPages`. This overload i |
| `@tanstack/react-query` | `useIsFetching` | `(filters?: Omit<QueryFilters, "fetchStatus"> \| undefined, queryClient?: any) => number` | The `useIsFetching` hook returns the `number` of the queries that your application is loading or fetching in the background (useful for app-wide loading indicators). |
| `@tanstack/react-query` | `useIsMutating` | `(filters?: Omit<MutationFilters, "status"> \| undefined, queryClient?: any) => number` | The `useIsMutating` hook returns the `number` of mutations that your application currently has `pending` (useful for app-wide loading indicators). |
| `@tanstack/react-query` | `useIsRestoring` | `() => boolean` | If you are using `PersistQueryClientProvider`, you can also use the `useIsRestoring` hook alongside it to check if a restore is currently in progress. `useQuery` and friends also c |
| `@tanstack/react-query` | `useMutation` | `(options: UseMutationOptions<TData, TError, TVariables, TOnMutateResult>, queryClient?: any) => any` | Unlike queries, mutations are typically used to create/update/delete data or perform server side-effects. `useMutation` is the hook for that. |
| `@tanstack/react-query` | `useMutationState` | `(options?: MutationStateOptions<TResult, TMutation> \| undefined, queryClient?: any) => TResult[]` | `useMutationState` is a hook that gives you access to all mutations in the `MutationCache`. You can pass `filters` ({@link MutationFilters }) to narrow down your mutations, and `se |
| `@tanstack/react-query` | `usePrefetchInfiniteQuery` | `(options: any, queryClient?: any) => void` | `usePrefetchInfiniteQuery` does not return anything, it should be used just to fire a prefetch during render, before a suspense boundary that wraps a component that uses `useSuspen |
| `@tanstack/react-query` | `usePrefetchQuery` | `(options: any, queryClient?: any) => void` | `usePrefetchQuery` does not return anything, it should be used just to fire a prefetch during render, before a suspense boundary that wraps a component that uses `useSuspenseQuery` |
| `@tanstack/react-query` | `useQueries` | `(__0: { queries: readonly [...T extends [] ? [] : T extends [infer Head] ? [GetUseQueryOption..., queryClient?: any) => TCombinedResult` | The `useQueries` hook can be used to fetch a variable number of queries. The `queries` key accepts an array with query option objects mostly identical to `useQuery` — the top-level |
| `@tanstack/react-query` | `useQuery` | `(options: DefinedInitialDataOptions<TQueryFnData, TError, TData, TQueryKey>, queryClient?: any) => DefinedQueryObserverResult<TData, TError>` | This overload is selected when `initialData` is known to be defined, so the resulting `data` is typed as never `undefined` (unless a `select` changes `TData` to include `undefined` |
| `@tanstack/react-query` | `useQueryClient` | `(queryClient?: any) => QueryClient` | The `useQueryClient` hook returns the current `QueryClient` instance. |
| `@tanstack/react-query` | `useQueryErrorResetBoundary` | `() => QueryErrorResetBoundaryValue` | This hook will reset any query errors within the closest `QueryErrorResetBoundary`. If there is no boundary defined it will reset them globally. |
| `@tanstack/react-query` | `useSuspenseInfiniteQuery` | `(options: UseSuspenseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryKey, TPageParam>, queryClient?: any) => OmitKeyof<DefinedInfiniteQueryObserverResult<TData, TError>, "isPlaceholderDa...` | The options for `useSuspenseInfiniteQuery` are the same as for `useInfiniteQuery`, except for `throwOnError`, `enabled`, and `placeholderData`. Caveat: cancellation does not work. |
| `@tanstack/react-query` | `useSuspenseQueries` | `(options: { queries: readonly [...T extends [] ? [] : T extends [infer Head] ? [GetUseSuspenseQue..., queryClient?: any) => TCombinedResult` | The options for `useSuspenseQueries` are the same as for `useQueries`, except that the top-level `subscribed` option isn't supported, and each `query` can't have `throwOnError`, `e |
| `@tanstack/react-query` | `useSuspenseQuery` | `(options: UseSuspenseQueryOptions<TQueryFnData, TError, TData, TQueryKey>, queryClient?: any) => DistributiveOmit<DefinedQueryObserverResult<TData, TError>, "isPlaceholderData">` | The options for `useSuspenseQuery` are the same as for `useQuery`, except for `throwOnError`, `enabled`, and `placeholderData` — and `queryFn` may not be `skipToken`, since Suspens |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@tanstack/react-query` | `AnyUseBaseQueryOptions` | {@link UseBaseQueryOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any query in a helper function. |
| `@tanstack/react-query` | `AnyUseInfiniteQueryOptions` | {@link UseInfiniteQueryOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any query in a helper functio |
| `@tanstack/react-query` | `AnyUseMutationOptions` | {@link UseMutationOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any mutation in a helper function. |
| `@tanstack/react-query` | `AnyUseQueryOptions` | {@link UseQueryOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any query in a helper function. |
| `@tanstack/react-query` | `AnyUseSuspenseInfiniteQueryOptions` | {@link UseSuspenseInfiniteQueryOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any query in a helper |
| `@tanstack/react-query` | `AnyUseSuspenseQueryOptions` | {@link UseSuspenseQueryOptions} with all type parameters set to `any`, useful when the specific types aren't relevant, e.g. when accepting options for any query in a helper functio |
| `@tanstack/react-query` | `DefinedInitialDataInfiniteOptions` | The options accepted by the `infiniteQueryOptions` overload selected when `initialData` is known to be defined — `data` is never `undefined` (unless a `select` changes `TData` to i |
| `@tanstack/react-query` | `DefinedInitialDataOptions` | The options accepted by the `queryOptions` overload selected when `initialData` is known to be defined — `data` is never `undefined` (unless a `select` changes `TData` to include ` |
| `@tanstack/react-query` | `DefinedUseInfiniteQueryResult` | The result of `useInfiniteQuery` when `initialData` is set — `data` is never `undefined` (unless a `select` changes `TData` to include `undefined`). Re-exports {@link DefinedInfini |
| `@tanstack/react-query` | `DefinedUseQueryResult` | The result of `useQuery` when `initialData` is set, or of `useSuspenseQuery` before the `isPlaceholderData` omission — `data` is never `undefined` (unless a `select` changes `TData |
| `@tanstack/react-query` | `HydrationBoundaryProps` | The props accepted by `HydrationBoundary`. |
| `@tanstack/react-query` | `QueriesOptions` | The `queries` array accepted by `useQueries`. Recursively unwraps each tuple element so every entry's `queryFn`/`select`/`throwOnError` are inferred individually, up to 20 elements |
| `@tanstack/react-query` | `QueriesResults` | The result type returned by `useQueries`, when no `combine` is provided. Mirrors {@link QueriesOptions}: each tuple element's result type is inferred individually, up to 20 element |
| `@tanstack/react-query` | `QueryClientProviderProps` | The props accepted by `QueryClientProvider`. |
| `@tanstack/react-query` | `QueryErrorClearResetFunction` | Clears the reset state, so queries know not to try again until the boundary is reset again. |
| `@tanstack/react-query` | `QueryErrorIsResetFunction` | Returns whether the boundary has been reset and not yet cleared. |
| `@tanstack/react-query` | `QueryErrorResetBoundaryFunction` | A render-prop function usable as `children` on `QueryErrorResetBoundary`. |
| `@tanstack/react-query` | `QueryErrorResetBoundaryProps` | The props accepted by `QueryErrorResetBoundary`. |
| `@tanstack/react-query` | `QueryErrorResetFunction` | Resets any query errors within the boundary, so queries know they can try again. |
| `@tanstack/react-query` | `SuspenseQueriesOptions` | The `queries` array accepted by `useSuspenseQueries`. Recursively unwraps each tuple element so every entry's `queryFn`/`select` are inferred individually, up to 20 elements — past |
| `@tanstack/react-query` | `SuspenseQueriesResults` | The result type returned by `useSuspenseQueries`, when no `combine` is provided. Mirrors {@link SuspenseQueriesOptions}: each tuple element's result type is inferred individually,  |
| `@tanstack/react-query` | `UndefinedInitialDataInfiniteOptions` | The options accepted by the `infiniteQueryOptions` overload selected when `initialData` is omitted, may be `undefined`, or is a function that may return `undefined` — `data` may be |
| `@tanstack/react-query` | `UndefinedInitialDataOptions` | The options accepted by the `queryOptions` overload selected when `initialData` is omitted, may be `undefined`, or is a function that may return `undefined` — `data` may be `undefi |
| `@tanstack/react-query` | `UnusedSkipTokenInfiniteOptions` | The options accepted by the `infiniteQueryOptions` overload selected when `queryFn` is not `skipToken` and `initialData` is omitted, may be `undefined`, or is a function that may r |
| `@tanstack/react-query` | `UnusedSkipTokenOptions` | The options accepted by the `queryOptions` overload selected when `queryFn` is not `skipToken` and `initialData` is omitted, may be `undefined`, or is a function that may return `u |
| `@tanstack/react-query` | `UseBaseMutationResult` | The result of `useMutation`. Same as {@link MutationObserverResult } from `@tanstack/query-core`, with `mutate` narrowed to the fire-and-forget {@link UseMutateFunction} signature, |
| `@tanstack/react-query` | `UseBaseQueryOptions` | The options shared by `useQuery` and `useSuspenseQuery`. Extends {@link QueryObserverOptions } from `@tanstack/query-core` with the `react-query`-specific `subscribed` option. |
| `@tanstack/react-query` | `UseBaseQueryResult` | The result of `useQuery` when `initialData` isn't set — `data` may be `undefined` while the query is `pending`. Re-exports {@link QueryObserverResult } from `@tanstack/query-core`. |
| `@tanstack/react-query` | `UseInfiniteQueryOptions` | The options accepted by `useInfiniteQuery`. Extends {@link InfiniteQueryObserverOptions } from `@tanstack/query-core` with the `react-query`-specific `subscribed` option, minus `su |
| `@tanstack/react-query` | `UseInfiniteQueryResult` | The result of `useInfiniteQuery` when `initialData` isn't set — `data` may be `undefined` while the query is `pending`. Re-exports {@link InfiniteQueryObserverResult } from `@tanst |
| `@tanstack/react-query` | `UseMutateAsyncFunction` | The type of `mutateAsync`, as returned by `useMutation`. Similar to {@link UseMutateFunction}, but returns a promise which can be awaited. |
| `@tanstack/react-query` | `UseMutateFunction` | The type of `mutate`, as returned by `useMutation`. Forwards the variables (and an optional per-call `onSuccess`/`onError`/`onSettled`) to the underlying `mutate` call. Fire-and-fo |
| `@tanstack/react-query` | `UseMutationOptions` | The options accepted by `useMutation`. Same as {@link MutationObserverOptions } from `@tanstack/query-core`, minus the internal `_defaulted` flag. |
| `@tanstack/react-query` | `UseMutationResult` | The result of `useMutation`. Same as {@link UseBaseMutationResult}. |
| `@tanstack/react-query` | `UsePrefetchInfiniteQueryOptions` | The options accepted by `usePrefetchInfiniteQuery` — everything you can pass to `queryClient.infiniteQuery`, except `queryFn` is required unless a default query function has been d |
| `@tanstack/react-query` | `UsePrefetchQueryOptions` | The options accepted by `usePrefetchQuery` — everything you can pass to `queryClient.query`, except `queryFn` is required unless a default query function has been defined. |
| `@tanstack/react-query` | `UseQueryOptions` | The options accepted by `useQuery`. Same as {@link UseBaseQueryOptions}, minus `suspense` (which `react-query` derives from which hook you call rather than exposing as an option). |
| `@tanstack/react-query` | `UseQueryResult` | The result of `useQuery`. Same as {@link UseBaseQueryResult}. |
| `@tanstack/react-query` | `UseSuspenseInfiniteQueryOptions` | The options accepted by `useSuspenseInfiniteQuery`. Same as {@link UseInfiniteQueryOptions}, minus `enabled`, `throwOnError`, and `placeholderData` — Suspense hooks cannot render a |
| `@tanstack/react-query` | `UseSuspenseInfiniteQueryResult` | The result of `useSuspenseInfiniteQuery`. Same as {@link DefinedUseInfiniteQueryResult}, minus `isPlaceholderData` — Suspense hooks never render placeholder data. |
| `@tanstack/react-query` | `UseSuspenseQueryOptions` | The options accepted by `useSuspenseQuery`. Same as {@link UseQueryOptions}, minus `enabled`, `throwOnError`, and `placeholderData` — Suspense hooks cannot render a "disabled" or " |
| `@tanstack/react-query` | `UseSuspenseQueryResult` | The result of `useSuspenseQuery`. Same as {@link DefinedUseQueryResult}, minus `isPlaceholderData` — always `false` on that type, so this drops the dead field rather than an active |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
