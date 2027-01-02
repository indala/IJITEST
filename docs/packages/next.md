# `next`

- **Installed Version**: `16.5.3` (`package.json` range: `16.5.3`)
- **Dependency Type**: `dependency`
- **Description**: The React Framework
- **License**: `MIT`
- **Homepage**: https://nextjs.org
- **Project Usage**: Imported in **214** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/server/next.js`
- **Types**: `index.d.ts`
- **CLI Binaries**: `next` (`./dist/bin/next`)
- **Peer Dependencies**: `@opentelemetry/api@^1.1.0`, `@playwright/test@^1.51.1`, `babel-plugin-react-compiler@*`, `react@^18.2.0 || 19.0.0-rc-de68d2f4-20241204 || ^19.0.0`, `react-dom@^18.2.0 || 19.0.0-rc-de68d2f4-20241204 || ^19.0.0`, `sass@^1.3.0`

## Usage in This Repository

- **Imported Subpaths**: `next/cache`, `next/headers`, `next/link`, `next/navigation`, `next`, `next/image`, `next/server`, `next/font/google`, `next/dynamic`, `next/script`
- **Files**:
  - `next.config.ts`
  - `src/actions/announcements.ts`
  - `src/actions/applications.ts`
  - `src/actions/archives.ts`
  - `src/actions/author-submissions.ts`
  - `src/actions/blinding.ts`
  - `src/actions/citations.ts`
  - `src/actions/doi-registration.ts`
  - `src/actions/email-templates.ts`
  - `src/actions/messages.ts`
  - `src/actions/notifications.ts`
  - `src/actions/payments.ts`
  - `src/actions/paypal-actions.ts`
  - `src/actions/production.ts`
  - `src/actions/profile.ts`
  - `src/actions/promotion.ts`
  - `src/actions/publications.ts`
  - `src/actions/references.ts`
  - `src/actions/reviewer.ts`
  - `src/actions/reviews.ts`
  - ...and 194 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/actions/announcements.ts` | `next/cache` | `{ revalidatePath, updateTag, cacheLife, cacheTag }` |
| `src/actions/applications.ts` | `next/cache` | `{ revalidatePath, updateTag }` |
| `src/actions/archives.ts` | `next/cache` | `{ cacheLife, cacheTag }` |
| `src/actions/author-submissions.ts` | `next/cache` | `{ revalidatePath, updateTag }` |
| `src/actions/blinding.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/citations.ts` | `next/cache` | `"server-only"; import { revalidatePath }` |
| `src/actions/doi-registration.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/email-templates.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/messages.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/notifications.ts` | `next/cache` | `{ updateTag, revalidateTag, cacheLife, cacheTag }` |
| `src/actions/payments.ts` | `next/cache` | `{ revalidatePath, updateTag }` |
| `src/actions/paypal-actions.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/production.ts` | `next/cache` | `{ revalidatePath }` |
| `src/actions/profile.ts` | `next/cache` | `{ revalidatePath, updateTag }` |
| `src/actions/promotion.ts` | `next/cache` | `{ revalidatePath }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `next/cache` | `cacheLife` | `(profile: "default") => void` | Cache this `"use cache"` for a timespan defined by the `"default"` profile. ``` stale: 300 seconds (5 minutes) revalidate: 900 seconds (15 minutes) expire: never ``` This cache may |
| `next/cache` | `unstable_cache` | `(cb: T, keyParts?: string[] \| undefined, options?: { revalidate?: number \| false \| undefined; tags?: string[] \| undefined; } \| undefined) => T` | This function allows you to cache the results of expensive operations, like database queries, and reuse them across multiple requests. Read more: [Next.js Docs: `unstable_cache`](h |
| `next/cache` | `revalidatePath` | `(originalPath: string, type?: "layout" \| "page" \| undefined) => undefined` | This function allows you to purge [cached data](https://nextjs.org/docs/app/building-your-application/caching) on-demand for a specific path. Read more: [Next.js Docs: `revalidateP |
| `next/cache` | `revalidateTag` | `(tag: string, profile: string \| CacheLifeConfig) => undefined` | This function allows you to purge [cached data](https://nextjs.org/docs/app/building-your-application/caching) on-demand for a specific cache tag. The second argument specifies a [ |
| `next/cache` | `updateTag` | `(tag: string) => undefined` | This function allows you to update [cached data](https://nextjs.org/docs/app/building-your-application/caching) on-demand for a specific cache tag. This can only be called from wit |
| `next/cache` | `refresh` | `() => void` | Refreshes the current route from a Server Action. This clears client cache entries used for back/forward navigation, but keeps other prefetched routes and server-side cached data.  |
| `next/cache` | `unstable_noStore` | `() => void` | This function can be used to declaratively opt out of static rendering and indicate a particular component should not be cached. It marks the current scope as dynamic. - In [non-PP |
| `next/cache` | `io` | `() => Promise<void>` | This function allows you to indicate that the code following it performs I/O or accesses dynamic data sources such as `new Date()` or `Math.random()`. During prerendering it will p |
| `next/cache` | `cacheTag` | `(...tags: string[]) => void` | — |
| `next/cache` | `unstable_cacheLife` | `(profile: "default") => void` | — |
| `next/cache` | `unstable_cacheTag` | `(...tags: string[]) => void` | — |
| `next/cache` | `navigation` | `() => Promise<void>` | This function allows you to indicate that the subsequent code should be deferred to the actual navigation instead of rendering during a runtime prefetch. Runtime prefetches are ren |
| `next/cache` | `prefetch` | `() => Promise<void>` | When `partialPrefetching` is enabled, this function allows you to indicate that the subsequent code should be excluded from the shell. It will be deferred until a prefetch (i.e. wh |
| `next/headers` | `cookies` | `() => Promise<ReadonlyRequestCookies>` | — |
| `next/headers` | `headers` | `() => Promise<ReadonlyHeaders>` | This function allows you to read the HTTP incoming request headers in [Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components), [Serve |
| `next/headers` | `draftMode` | `() => Promise<DraftMode>` | — |
| `next/link` | `default` | `(props: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps<any>> & LinkProps<any> & ...) => ReactNode` | A React component that extends the HTML `<a>` element to provide [prefetching](https://nextjs.org/docs/app/building-your-application/routing/linking-and-navigating#2-prefetching) a |
| `next/link` | `useLinkStatus` | `() => { pending: boolean; }` | — |
| `next/navigation` | `useSearchParams` | `() => ReadonlyURLSearchParams` | A [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components) hook that lets you *read* the current URL's search parameters. Learn more ab |
| `next/navigation` | `usePathname` | `() => string` | A [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components) hook that lets you read the current URL's pathname. |
| `next/navigation` | `useRouter` | `() => AppRouterInstance` | This hook allows you to programmatically change routes inside [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components). |
| `next/navigation` | `useParams` | `() => T` | A [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components) hook that lets you read a route's dynamic params filled in by the current UR |
| `next/navigation` | `useSelectedLayoutSegments` | `(parallelRouteKey?: string \| undefined) => string[]` | A [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components) hook that lets you read the active route segments **below** the Layout it is |
| `next/navigation` | `useSelectedLayoutSegment` | `(parallelRouteKey?: string \| undefined) => string \| null` | A [Client Component](https://nextjs.org/docs/app/building-your-application/rendering/client-components) hook that lets you read the active route segment **one level below** the Lay |
| `next/navigation` | `ServerInsertedHTMLContext` | `(props: ProviderProps<ServerInsertedHTMLHook \| null>) => ReactNode` | — |
| `next/navigation` | `useServerInsertedHTML` | `(callback: () => ReactNode) => void` | — |
| `next/navigation` | `unstable_isUnrecognizedActionError` | `(error: unknown) => boolean` | Check whether a server action call failed because the server action was not recognized by the server. This can happen if the client and the server are not from the same deployment. |
| `next/navigation` | `notFound` | `() => never` | — |
| `next/navigation` | `forbidden` | `() => never` | — |
| `next/navigation` | `unauthorized` | `() => never` | — |
| `next/navigation` | `redirect` | `(url: string, type?: RedirectType \| undefined) => never` | This function allows you to redirect the user to another URL. It can be used in [Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-component |
| `next/navigation` | `permanentRedirect` | `(url: string, type?: RedirectType \| undefined) => never` | This function allows you to redirect the user to another URL. It can be used in [Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-component |
| `next/navigation` | `unstable_rethrow` | `(error: unknown) => void` | This function should be used to rethrow internal Next.js errors so that they can be handled by the framework. When wrapping an API that uses errors to interrupt control flow, you s |
| `next` | `default` | `(options: Omit<next/dist/server/base-server.Options \| next/dist/server/dev/next-dev-server.Option...) => NextWrapperServer` | — |
| `next/image` | `default` | `(props: ImageProps & RefAttributes<HTMLImageElement \| null>) => ReactNode` | The `Image` component is used to optimize images. Read more: [Next.js docs: `Image`](https://nextjs.org/docs/app/api-reference/components/image) |
| `next/image` | `getImageProps` | `(imgProps: ImageProps) => { props: ImgProps; }` | For more advanced use cases, you can call `getImageProps()` to get the props that would be passed to the underlying `<img>` element, and instead pass to them to another component,  |
| `next/server` | `userAgentFromString` | `(input: string \| undefined) => UserAgent` | — |
| `next/server` | `userAgent` | `(__0: { headers: Headers; }) => UserAgent` | — |
| `next/server` | `ImageResponse` | `() => never` | **DEPRECATED**: ImageResponse moved from "next/server" to "next/og" since Next.js 14, please import from "next/og" instead. Migration with codemods: https://nextjs.org/docs/app/building-your-application/upgrading/codemods#next-og-import |
| `next/server` | `after` | `(task: AfterTask<T>) => void` | This function allows you to schedule callbacks to be executed after the current request finishes. |
| `next/server` | `connection` | `() => Promise<void>` | This function allows you to indicate that you require an actual user Request before continuing. During prerendering it will never resolve and during rendering it resolves immediate |
| `next/font/google` | `ABeeZee` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "italic" \| ("normal" \| "italic")[] \| unde...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `ADLaM_Display` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `AR_One_Sans` | `(options?: { weight?: "400" \| "500" \| "600" \| "700" \| "variable" \| ("400" \| "500" \| "600" \| "700")...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Abel` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Abhaya_Libre` | `(options: { weight: "400" \| "500" \| "600" \| "700" \| "800" \| ("400" \| "500" \| "600" \| "700" \| "800...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Aboreto` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Abril_Fatface` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Abyssinica_SIL` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Aclonica` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Acme` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Actor` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Adamina` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Advent_Pro` | `(options?: { weight?: "400" \| "500" \| "600" \| "700" \| "variable" \| "800" \| "100" \| "200" \| "300" \|...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Afacad` | `(options?: { weight?: "400" \| "500" \| "600" \| "700" \| "variable" \| ("400" \| "500" \| "600" \| "700")...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Afacad_Flux` | `(options?: { weight?: "400" \| "500" \| "600" \| "700" \| "variable" \| "800" \| "100" \| "200" \| "300" \|...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Agbalumo` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Agdasima` | `(options: { weight: "400" \| "700" \| ("400" \| "700")[]; style?: "normal" \| "normal"[] \| undefined;...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Agu_Display` | `(options?: { weight?: "400" \| "400"[] \| "variable" \| undefined; style?: "normal" \| "normal"[] \| un...) => T extends undefined ? NextFont : NextFontWithVariable` | — |
| `next/font/google` | `Aguafina_Script` | `(options: { weight: "400" \| "400"[]; style?: "normal" \| "normal"[] \| undefined; display?: Display...) => T extends undefined ? NextFont : NextFontWithVariable` | — |

_Showing first 60 of 2005 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `next/navigation` | `ReadonlyURLSearchParams` | `(init?: string \| string[][] \| Record<string, string> \| URLSearchParams \| undefined) => ReadonlyURLSearchParams` | `append`, `delete`, `set`, `sort` | A read-only version of URLSearchParams that throws errors when mutation methods are called. This ensures that the URLSearchParams returned by useSearchParams() cannot be mutated. |
| `next/server` | `NextFetchEvent` | `(params: { request: NextRequest; page: string; context: { waitUntil: WaitUntil; } \| undefined; }) => NextFetchEvent` | `sourcePage`, `request`, `respondWith` | — |
| `next/server` | `NextRequest` | `(input: URL \| RequestInfo, init?: RequestInit \| undefined) => NextRequest` | `cookies`, `nextUrl`, `page`, `ua`, `url` | This class extends the [Web `Request` API](https://developer.mozilla.org/docs/Web/API/Request) with additional convenience methods. Read more: [Next.js Docs: `NextRequest`](https:/ |
| `next/server` | `NextResponse` | `(body?: BodyInit \| null \| undefined, init?: ResponseInit \| undefined) => NextResponse<Body>` | `Body`, `cookies` | This class extends the [Web `Response` API](https://developer.mozilla.org/docs/Web/API/Response) with additional convenience methods. Read more: [Next.js Docs: `NextResponse`](http |
| `next/server` | `URLPattern` | `(init?: URLPatternInput \| undefined, baseURL?: string \| undefined) => _URLPattern` | — | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `next/navigation` | `RedirectType` | `{ readonly push: "push"; readonly replace: "replace"; }` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `next/cache` | `CacheHandler` | — |
| `next/cache` | `CacheEntry` | — |
| `next/cache` | `CacheLifeProfiles` | — |
| `next/link` | `LinkProps` | — |
| `next` | `ServerRuntime` | — |
| `next` | `NextConfig` | — |
| `next` | `NextAdapter` | — |
| `next` | `NextAdapterCapabilities` | — |
| `next` | `PrerenderBypassCondition` | — |
| `next` | `AdapterOutput` | — |
| `next` | `Metadata` | Metadata interface to describe all the metadata fields that can be set in a document. |
| `next` | `ResolvedMetadata` | ResolvedMetadata represents the fully processed metadata after defaults are applied and relative URLs are composed with `metadataBase`. |
| `next` | `ResolvingMetadata` | — |
| `next` | `Viewport` | Interface for the viewport configuration. |
| `next` | `ResolvingViewport` | — |
| `next` | `ResolvedViewport` | — |
| `next` | `Instant` | — |
| `next` | `ParamMatching` | Optional contextual typing for parameter matching exports. Use `satisfies ParamMatching` to check modes without widening the object's keys, or provide parameter names for an explic |
| `next` | `RouterTransitionType` | — |
| `next` | `RouterTransitionPrefetchIntent` | — |
| `next` | `RouterTransitionEvent` | — |
| `next` | `RouterTransitionStartEvent` | — |
| `next` | `Route` | Stub route type for typedRoutes before `next dev` or `next build` is run |
| `next` | `Redirect` | — |
| `next` | `NextPage` | `NextPage` type, use it as a guide to create `pages`. |
| `next` | `FileSizeSuffix` | — |
| `next` | `SizeLimit` | — |
| `next` | `ResponseLimit` | — |
| `next` | `PageConfig` | `Config` type, use it for export const config |
| `next` | `NextPageContext` | `Next` context |
| `next` | `NextComponentType` | — |
| `next` | `NextApiResponse` | Next `API` route response |
| `next` | `NextApiRequest` | Next `API` route request |
| `next` | `NextApiHandler` | Next `API` route handler |
| `next` | `PreviewData` | — |
| `next` | `GetStaticPropsContext` | Context object passed into `getStaticProps`. |
| `next` | `GetStaticPropsResult` | The return type of `getStaticProps`. |
| `next` | `GetStaticProps` | Static Site Generation feature for Next.js. |
| `next` | `InferGetStaticPropsType` | — |
| `next` | `GetStaticPathsContext` | — |
| `next` | `GetStaticPathsResult` | The return type of `getStaticPaths`. |
| `next` | `GetStaticPaths` | Define a list of paths to be statically generated if dynamic routes exist. |
| `next` | `GetServerSidePropsContext` | Context object passed into `getServerSideProps`. |
| `next` | `GetServerSidePropsResult` | The return type of `getServerSideProps`. |
| `next` | `GetServerSideProps` | Server-side Rendering feature for Next.js. |

_Showing first 45 of 66 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`ReadonlyURLSearchParams.append`** (`next/navigation`): Method unavailable on `ReadonlyURLSearchParams`. Read more: https://nextjs.org/docs/app/api-reference/functions/use-search-params#updating-searchparams
- **`ReadonlyURLSearchParams.delete`** (`next/navigation`): Method unavailable on `ReadonlyURLSearchParams`. Read more: https://nextjs.org/docs/app/api-reference/functions/use-search-params#updating-searchparams
- **`ReadonlyURLSearchParams.set`** (`next/navigation`): Method unavailable on `ReadonlyURLSearchParams`. Read more: https://nextjs.org/docs/app/api-reference/functions/use-search-params#updating-searchparams
- **`ReadonlyURLSearchParams.sort`** (`next/navigation`): Method unavailable on `ReadonlyURLSearchParams`. Read more: https://nextjs.org/docs/app/api-reference/functions/use-search-params#updating-searchparams
- **`NextFetchEvent.request`** (`next/server`): The `request` is now the first parameter and the API is now async. Read more: https://nextjs.org/docs/messages/middleware-new-signature
- **`NextFetchEvent.respondWith`** (`next/server`): Using `respondWith` is no longer needed. Read more: https://nextjs.org/docs/messages/middleware-new-signature
- **`NextRequest.page`** (`next/server`): `page` has been deprecated in favour of `URLPattern`. Read more: https://nextjs.org/docs/messages/middleware-request-page
- **`NextRequest.ua`** (`next/server`): `ua` has been removed in favour of \`userAgent\` function. Read more: https://nextjs.org/docs/messages/middleware-parse-user-agent
- **`NextMiddleware`** (`next/server`): Use `NextProxy` instead. Middleware has been renamed to Proxy. Read more: [Next.js Docs: Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- **`ImageResponse`** (`next/server`): ImageResponse moved from "next/server" to "next/og" since Next.js 14, please import from "next/og" instead. Migration with codemods: https://nextjs.org/docs/app/building-your-application/upgrading/codemods#next-og-import
- **`Props`** (`next/script`): Use `ScriptProps` instead.
- **`(declaration)`** (`types/global.d.ts`): * @deprecated Use `typeof window` instead */ readonly browser: boolean
