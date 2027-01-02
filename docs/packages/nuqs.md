# `nuqs`

- **Installed Version**: `2.10.3` (`package.json` range: `^2.10.3`)
- **Dependency Type**: `dependency`
- **Description**: Type-safe search params state manager for React - Like useState, but stored in the URL query string
- **License**: `MIT`
- **Homepage**: https://nuqs.dev
- **Project Usage**: Imported in **2** file(s)

## Package Entrypoints & Exports

- **Module (ESM)**: `dist/index.js`
- **Types**: `dist/index.d.ts`
- **Export Subpaths**: `nuqs/package.json`, `nuqs`, `nuqs/debug`, `nuqs/server`, `nuqs/testing`, `nuqs/adapters/react`, `nuqs/adapters/next`, `nuqs/adapters/next/app`, `nuqs/adapters/next/pages`, `nuqs/adapters/remix`, `nuqs/adapters/react-router`, `nuqs/adapters/react-router/v6`, `nuqs/adapters/react-router/v7`, `nuqs/adapters/react-router/v8`, `nuqs/adapters/tanstack-router`, `nuqs/adapters/custom`, `nuqs/adapters/testing`
- **Peer Dependencies**: `@remix-run/react@>=2`, `@tanstack/react-router@^1`, `next@>=14.2.0`, `react@>=18.2.0 || ^19.0.0-0`, `react-router@^5 || ^6 || ^7 || ^8`, `react-router-dom@^5 || ^6 || ^7`

## Usage in This Repository

- **Imported Subpaths**: `nuqs/adapters/next`, `nuqs`
- **Files**:
  - `src/components/providers/AppProviders.tsx`
  - `src/features/applications/components/ApplicationsRegistry.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/components/providers/AppProviders.tsx` | `nuqs/adapters/next` | `{ NuqsAdapter }` |
| `src/features/applications/components/ApplicationsRegistry.tsx` | `nuqs` | `{ useQueryStates, parseAsString }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `nuqs/adapters/next` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs` | `createLoader` | `(parsers: Parsers, __1?: CreateLoaderOptions<Parsers> \| undefined) => LoaderFunction<Parsers>` | — |
| `nuqs` | `createMultiParser` | `(parser: Omit<Require<MultiParser<T>, "parse" \| "serialize">, "type">) => MultiParserBuilder<T>` | — |
| `nuqs` | `createParser` | `(parser: Require<SingleParser<T>, "parse" \| "serialize">) => SingleParserBuilder<T>` | Wrap a set of parse/serialize functions into a builder pattern parser you can pass to one of the hooks, making its default value type safe. |
| `nuqs` | `createSerializer` | `(parsers: Parsers, __1?: CreateSerializerOptions<Parsers> \| undefined) => SerializeFunction<Parsers, BaseType, Return>` | — |
| `nuqs` | `createStandardSchemaV1` | `(parsers: Parsers, __1?: CreateStandardSchemaV1Options<Parsers, PartialOutput> \| undefined) => StandardSchemaV1<MaybePartial<PartialOutput, inferParserType<Parsers>>>` | — |
| `nuqs` | `debounce` | `(timeMs: number) => LimitUrlUpdates` | — |
| `nuqs` | `parseAsArrayOf` | `(itemParser: SingleParser<ItemType>, separator?: string \| undefined) => SingleParserBuilder<ItemType[]>` | A comma-separated list of items. Items are URI-encoded for safety, so they may not look nice in the URL. |
| `nuqs` | `parseAsJson` | `(validator: any) => SingleParserBuilder<T>` | Encode any object shape into the querystring value as JSON. Note: you may want to use `useQueryStates` for finer control over multiple related query keys. |
| `nuqs` | `parseAsNativeArrayOf` | `(itemParser: SingleParser<ItemType>) => Omit<MultiParserBuilder<ItemType[]>, "parseServerSide"> & { readonly defaultV...` | — |
| `nuqs` | `parseAsNumberLiteral` | `(validValues: readonly Literal[]) => SingleParserBuilder<Literal>` | Number-based literals provide better type-safety for known sets of values. You will need to pass the parseAsNumberLiteral function a list of your number values in order to validate |
| `nuqs` | `parseAsStringEnum` | `(validValues: Enum[]) => SingleParserBuilder<Enum>` | String-based enums provide better type-safety for known sets of values. You will need to pass the parseAsStringEnum function a list of your enum values in order to validate the que |
| `nuqs` | `parseAsStringLiteral` | `(validValues: readonly Literal[]) => SingleParserBuilder<Literal>` | String-based literals provide better type-safety for known sets of values. You will need to pass the parseAsStringLiteral function a list of your string values in order to validate |
| `nuqs` | `throttle` | `(timeMs: number) => LimitUrlUpdates` | — |
| `nuqs` | `useQueryState` | `(key: string, options: UseQueryStateOptions<T> & { defaultValue: T; }) => UseQueryStateReturn<T & {}, T>` | React state hook synchronized with a URL query string in Next.js This variant is used when providing a default value. This will make the returned state non-nullable when the query  |
| `nuqs` | `useQueryStates` | `(keyMap: KeyMap, options?: Partial<UseQueryStatesOptions<KeyMap>> \| undefined) => UseQueryStatesReturn<KeyMap>` | Synchronise multiple query string arguments to React state in Next.js |
| `nuqs/server` | `createLoader` | `(parsers: Parsers, __1?: CreateLoaderOptions<Parsers> \| undefined) => LoaderFunction<Parsers>` | — |
| `nuqs/server` | `createMultiParser` | `(parser: Omit<Require<MultiParser<T>, "parse" \| "serialize">, "type">) => MultiParserBuilder<T>` | — |
| `nuqs/server` | `createParser` | `(parser: Require<SingleParser<T>, "parse" \| "serialize">) => SingleParserBuilder<T>` | Wrap a set of parse/serialize functions into a builder pattern parser you can pass to one of the hooks, making its default value type safe. |
| `nuqs/server` | `createSearchParamsCache` | `(parsers: Parsers, __1?: { urlKeys?: Partial<Record<keyof Parsers, string>> \| undefined; } \| undefined) => CacheInterface<Parsers>` | — |
| `nuqs/server` | `createSerializer` | `(parsers: Parsers, __1?: CreateSerializerOptions<Parsers> \| undefined) => SerializeFunction<Parsers, BaseType, Return>` | — |
| `nuqs/server` | `createStandardSchemaV1` | `(parsers: Parsers, __1?: CreateStandardSchemaV1Options<Parsers, PartialOutput> \| undefined) => StandardSchemaV1<MaybePartial<PartialOutput, inferParserType<Parsers>>>` | — |
| `nuqs/server` | `debounce` | `(timeMs: number) => LimitUrlUpdates` | — |
| `nuqs/server` | `parseAsArrayOf` | `(itemParser: SingleParser<ItemType>, separator?: string \| undefined) => SingleParserBuilder<ItemType[]>` | A comma-separated list of items. Items are URI-encoded for safety, so they may not look nice in the URL. |
| `nuqs/server` | `parseAsJson` | `(validator: any) => SingleParserBuilder<T>` | Encode any object shape into the querystring value as JSON. Note: you may want to use `useQueryStates` for finer control over multiple related query keys. |
| `nuqs/server` | `parseAsNativeArrayOf` | `(itemParser: SingleParser<ItemType>) => Omit<MultiParserBuilder<ItemType[]>, "parseServerSide"> & { readonly defaultV...` | — |
| `nuqs/server` | `parseAsNumberLiteral` | `(validValues: readonly Literal[]) => SingleParserBuilder<Literal>` | Number-based literals provide better type-safety for known sets of values. You will need to pass the parseAsNumberLiteral function a list of your number values in order to validate |
| `nuqs/server` | `parseAsStringEnum` | `(validValues: Enum[]) => SingleParserBuilder<Enum>` | String-based enums provide better type-safety for known sets of values. You will need to pass the parseAsStringEnum function a list of your enum values in order to validate the que |
| `nuqs/server` | `parseAsStringLiteral` | `(validValues: readonly Literal[]) => SingleParserBuilder<Literal>` | String-based literals provide better type-safety for known sets of values. You will need to pass the parseAsStringLiteral function a list of your string values in order to validate |
| `nuqs/server` | `throttle` | `(timeMs: number) => LimitUrlUpdates` | — |
| `nuqs/testing` | `isParserBijective` | `(parser: SingleParserBuilder<T>, serialized: string, input: T) => boolean` | — |
| `nuqs/testing` | `testParseThenSerialize` | `(parser: SingleParserBuilder<T>, input: string) => boolean` | — |
| `nuqs/testing` | `testSerializeThenParse` | `(parser: SingleParserBuilder<T>, input: T) => boolean` | — |
| `nuqs/adapters/react` | `NuqsAdapter` | `(__0: AdapterProps & { children: ReactNode; fullPageNavigationOnShallowFalseUpdates?: boolean...) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/react` | `enableHistorySync` | `() => void` | Opt-in to syncing shallow updates of the URL with the useOptimisticSearchParams hook. By default, the useOptimisticSearchParams hook will only react to internal nuqs updates. If th |
| `nuqs/adapters/next/app` | `NuqsAdapter` | `(__0: AdapterProps & { children: ReactNode; }) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/next/pages` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/remix` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/remix` | `useOptimisticSearchParams` | `() => URLSearchParams` | — |
| `nuqs/adapters/react-router` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | **DEPRECATED**: This import will be removed in nuqs@3.0.0. Please pin your version of React Router in the import: - `nuqs/adapters/react-router/v6` - `nuqs/adapters/react-router/v7` - `nuqs/adapters/react-router/v8`. Note: this deprecated import (`nuqs/adapters/react-router`) is for React Router v6 only. |
| `nuqs/adapters/react-router` | `useOptimisticSearchParams` | `() => URLSearchParams` | **DEPRECATED**: This import will be removed in nuqs@3.0.0. Please pin your version of React Router in the import: - `nuqs/adapters/react-router/v6` - `nuqs/adapters/react-router/v7` - `nuqs/adapters/react-router/v8`. Note: this deprecated import (`nuqs/adapters/react-router`) is for React Router v6 only. |
| `nuqs/adapters/react-router/v6` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/react-router/v6` | `useOptimisticSearchParams` | `() => URLSearchParams` | — |
| `nuqs/adapters/react-router/v7` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/react-router/v7` | `useOptimisticSearchParams` | `() => URLSearchParams` | — |
| `nuqs/adapters/react-router/v8` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/react-router/v8` | `useOptimisticSearchParams` | `() => URLSearchParams` | — |
| `nuqs/adapters/tanstack-router` | `NuqsAdapter` | `(props: AdapterProps & { children: ReactNode; }) => ReactElement<ProviderProps<AdapterContext>, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/custom` | `renderQueryString` | `(search: URLSearchParams) => string` | — |
| `nuqs/adapters/custom` | `unstable_createAdapterProvider` | `(useAdapter: UseAdapterHook) => AdapterProvider` | Create a custom adapter (context provider) for nuqs to work with your framework / router. Adapters are based on React Context, |
| `nuqs/adapters/testing` | `NuqsTestingAdapter` | `(__0: TestingAdapterProps) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | — |
| `nuqs/adapters/testing` | `withNuqsTestingAdapter` | `(props?: Omit<TestingAdapterProps, "children"> \| undefined) => ({ children }: { children: ReactNode; }) => ReactElement<unknown, string \| JS...` | A higher order component that wraps the children with the NuqsTestingAdapter It allows creating wrappers for testing purposes by providing only the necessary props to the NuqsTesti |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `nuqs` | `defaultRateLimit` | `LimitUrlUpdates` | — |
| `nuqs` | `parseAsBoolean` | `SingleParserBuilder<boolean>` | — |
| `nuqs` | `parseAsFloat` | `SingleParserBuilder<number>` | — |
| `nuqs` | `parseAsHex` | `SingleParserBuilder<number>` | — |
| `nuqs` | `parseAsIndex` | `SingleParserBuilder<number>` | — |
| `nuqs` | `parseAsInteger` | `SingleParserBuilder<number>` | — |
| `nuqs` | `parseAsIsoDate` | `SingleParserBuilder<Date>` | Querystring encoded as an ISO-8601 string (UTC) without the time zone offset, and returned as a Date object. The Date is parsed without the time zone offset, making it at 00:00:00  |
| `nuqs` | `parseAsIsoDateTime` | `SingleParserBuilder<Date>` | Querystring encoded as an ISO-8601 string (UTC), and returned as a Date object. The date part must be a valid `YYYY-MM-DD` calendar date: impossible dates like 2021-02-29 and reduc |
| `nuqs` | `parseAsString` | `SingleParserBuilder<string>` | — |
| `nuqs` | `parseAsTimestamp` | `SingleParserBuilder<Date>` | Querystring encoded as the number of milliseconds since epoch, and returned as a Date object. |
| `nuqs/server` | `defaultRateLimit` | `LimitUrlUpdates` | — |
| `nuqs/server` | `parseAsBoolean` | `SingleParserBuilder<boolean>` | — |
| `nuqs/server` | `parseAsFloat` | `SingleParserBuilder<number>` | — |
| `nuqs/server` | `parseAsHex` | `SingleParserBuilder<number>` | — |
| `nuqs/server` | `parseAsIndex` | `SingleParserBuilder<number>` | — |
| `nuqs/server` | `parseAsInteger` | `SingleParserBuilder<number>` | — |
| `nuqs/server` | `parseAsIsoDate` | `SingleParserBuilder<Date>` | Querystring encoded as an ISO-8601 string (UTC) without the time zone offset, and returned as a Date object. The Date is parsed without the time zone offset, making it at 00:00:00  |
| `nuqs/server` | `parseAsIsoDateTime` | `SingleParserBuilder<Date>` | Querystring encoded as an ISO-8601 string (UTC), and returned as a Date object. The date part must be a valid `YYYY-MM-DD` calendar date: impossible dates like 2021-02-29 and reduc |
| `nuqs/server` | `parseAsString` | `SingleParserBuilder<string>` | — |
| `nuqs/server` | `parseAsTimestamp` | `SingleParserBuilder<Date>` | Querystring encoded as the number of milliseconds since epoch, and returned as a Date object. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `nuqs` | `CreateLoaderOptions` | — |
| `nuqs` | `CreateSerializerOptions` | — |
| `nuqs` | `CreateStandardSchemaV1Options` | — |
| `nuqs` | `GenericParser` | — |
| `nuqs` | `GenericParserBuilder` | — |
| `nuqs` | `HistoryOptions` | — |
| `nuqs` | `LoaderFunction` | — |
| `nuqs` | `LoaderInput` | — |
| `nuqs` | `LoaderOptions` | — |
| `nuqs` | `MultiParser` | — |
| `nuqs` | `MultiParserBuilder` | — |
| `nuqs` | `Nullable` | — |
| `nuqs` | `Options` | — |
| `nuqs` | `Parser` | — |
| `nuqs` | `ParserBuilder` | — |
| `nuqs` | `ParserMap` | — |
| `nuqs` | `ParserWithOptionalDefault` | — |
| `nuqs` | `SearchParams` | — |
| `nuqs` | `SetValues` | — |
| `nuqs` | `SingleParser` | — |
| `nuqs` | `SingleParserBuilder` | — |
| `nuqs` | `UrlKeys` | Helper type to define and reuse urlKey options to rename search params keys Usage: ```ts import { type UrlKeys } from 'nuqs' // or 'nuqs/server' export const coordinatesSearchParam |
| `nuqs` | `UseQueryStateOptions` | — |
| `nuqs` | `UseQueryStateReturn` | — |
| `nuqs` | `UseQueryStatesKeysMap` | — |
| `nuqs` | `UseQueryStatesOptions` | — |
| `nuqs` | `UseQueryStatesReturn` | — |
| `nuqs` | `Values` | — |
| `nuqs` | `inferParserType` | Type helper to extract the underlying returned data type of a parser or of an object describing multiple parsers and their associated keys. Usage: ```ts import { type inferParserTy |
| `nuqs/server` | `CreateLoaderOptions` | — |
| `nuqs/server` | `CreateSerializerOptions` | — |
| `nuqs/server` | `CreateStandardSchemaV1Options` | — |
| `nuqs/server` | `GenericParser` | — |
| `nuqs/server` | `GenericParserBuilder` | — |
| `nuqs/server` | `HistoryOptions` | — |
| `nuqs/server` | `LoaderFunction` | — |
| `nuqs/server` | `LoaderInput` | — |
| `nuqs/server` | `LoaderOptions` | — |
| `nuqs/server` | `MultiParser` | — |
| `nuqs/server` | `MultiParserBuilder` | — |
| `nuqs/server` | `Nullable` | — |
| `nuqs/server` | `Options` | — |
| `nuqs/server` | `Parser` | — |
| `nuqs/server` | `ParserBuilder` | — |
| `nuqs/server` | `ParserMap` | — |

_Showing first 45 of 58 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`LoaderOptions`** (`nuqs`): Use `CreateLoaderOptions` instead.
- **`Parser`** (`nuqs`): use SingleParser instead
- **`ParserBuilder`** (`nuqs`): use SingleParserBuilder instead
- **`LoaderOptions`** (`nuqs/server`): Use `CreateLoaderOptions` instead.
- **`Parser`** (`nuqs/server`): use SingleParser instead
- **`ParserBuilder`** (`nuqs/server`): use SingleParserBuilder instead
- **`NuqsAdapter`** (`nuqs/adapters/react-router`): This import will be removed in nuqs@3.0.0. Please pin your version of React Router in the import: - `nuqs/adapters/react-router/v6` - `nuqs/adapters/react-router/v7` - `nuqs/adapters/react-router/v8`. Note: this deprecated import (`nuqs/adapters/react-router`) is for React Router v6 only.
- **`useOptimisticSearchParams`** (`nuqs/adapters/react-router`): This import will be removed in nuqs@3.0.0. Please pin your version of React Router in the import: - `nuqs/adapters/react-router/v6` - `nuqs/adapters/react-router/v7` - `nuqs/adapters/react-router/v8`. Note: this deprecated import (`nuqs/adapters/react-router`) is for React Router v6 only.
