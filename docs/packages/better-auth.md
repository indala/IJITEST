# `better-auth`

- **Installed Version**: `1.7.32` (`package.json` range: `^1.7.32`)
- **Dependency Type**: `dependency`
- **Description**: The most comprehensive authentication framework for TypeScript.
- **License**: `MIT`
- **Homepage**: https://better-auth.com
- **Project Usage**: Imported in **3** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/index.mjs`
- **Module (ESM)**: `./dist/index.mjs`
- **Types**: `./dist/index.d.mts`
- **Export Subpaths**: `better-auth`, `better-auth/minimal`, `better-auth/social-providers`, `better-auth/client`, `better-auth/client/plugins`, `better-auth/types`, `better-auth/crypto`, `better-auth/cookies`, `better-auth/cookies/utils`, `better-auth/oauth2`, `better-auth/react`, `better-auth/solid`, `better-auth/lynx`, `better-auth/test`, `better-auth/api`, `better-auth/db`, `better-auth/vue`, `better-auth/plugins`, `better-auth/svelte-kit`, `better-auth/solid-start`
- **Peer Dependencies**: `@lynx-js/react@*`, `@prisma/client@^5.0.0 || ^6.0.0 || ^7.0.0`, `@sveltejs/kit@^2.0.0 || ^3.0.0`, `@tanstack/react-start@^1.0.0`, `@tanstack/solid-start@^1.0.0`, `@types/react@^18.0.0 || ^19.0.0`, `drizzle-kit@>=0.31.4 || >=1.0.0-beta.1`, `drizzle-orm@^0.45.2 || >=1.0.0-rc.1 <2.0.0`, `mongodb@^6.0.0 || ^7.0.0`, `mysql2@^3.0.0`, `next@^14.0.0 || ^15.0.0 || ^16.0.0`, `pg@^8.0.0`, `prisma@^5.0.0 || ^6.0.0 || ^7.0.0`, `react@^18.0.0 || ^19.0.0`, `react-dom@^18.0.0 || ^19.0.0`, `solid-js@^1.0.0`, `svelte@^4.0.0 || ^5.0.0`, `vitest@^2.0.0 || ^3.0.0 || ^4.0.0 || ^5.0.0`, `vue@^3.0.0`

## Usage in This Repository

- **Imported Subpaths**: `better-auth/next-js`, `better-auth/react`, `better-auth/client/plugins`, `better-auth`, `better-auth/api`
- **Files**:
  - `src/app/api/auth/[...all]/route.ts`
  - `src/lib/auth-client.ts`
  - `src/lib/auth.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/app/api/auth/[...all]/route.ts` | `better-auth/next-js` | `{ toNextJsHandler }` |
| `src/lib/auth-client.ts` | `better-auth/react` | `{ createAuthClient }` |
| `src/lib/auth-client.ts` | `better-auth/client/plugins` | `{ inferAdditionalFields }` |
| `src/lib/auth.ts` | `better-auth` | `"server-only"; import { betterAuth }` |
| `src/lib/auth.ts` | `better-auth/api` | `{ APIError, createAuthMiddleware }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `better-auth/next-js` | `toNextJsHandler` | `(auth: { handler: (request: Request) => Promise<Response>; } \| ((request: Request) => Promise<...) => { GET: (request: Request) => Promise<Response>; POST: (request: Request) => P...` | — |
| `better-auth/next-js` | `nextCookies` | `() => { id: "next-cookies"; version: string; hooks: { before: { matcher(ctx: any): ...` | — |
| `better-auth/react` | `createAuthClient` | `(options?: Option \| undefined) => ReactAuthClient<Option>` | — |
| `better-auth/react` | `useStore` | `(store: SomeStore, options?: UseStoreOptions<SomeStore> \| undefined) => StoreValue<SomeStore>` | Subscribe to store changes and get store's value. Can be used with store builder too. ```js import { useStore } from 'nanostores/react' import { router } from '../store/router' exp |
| `better-auth/client/plugins` | `InferServerPlugin` | `() => { id: "infer-server-plugin"; version: string; $InferServerPlugin: (AuthOrOpti...` | — |
| `better-auth/client/plugins` | `adminClient` | `(options?: O \| undefined) => { id: "admin-client"; version: string; $InferServerPlugin: { id: "admin"; ver...` | — |
| `better-auth/client/plugins` | `anonymousClient` | `() => { id: "anonymous"; version: string; $InferServerPlugin: { id: "anonymous"; ve...` | — |
| `better-auth/client/plugins` | `backupCode2fa` | `(opts: BackupCodeOptions) => { id: "backup_code"; version: string; endpoints: { verifyBackupCode: any; gen...` | — |
| `better-auth/client/plugins` | `clientSideHasPermission` | `(input: HasPermissionBaseInput) => boolean` | Using the same `hasPermissionFn` function, but without the need for a `ctx` parameter or the `organizationId` parameter. |
| `better-auth/client/plugins` | `createSignInPopup` | `(__0: SignInPopupDeps) => (opts: SignInPopupOptions) => Promise<SignInPopupResult>` | Builds `signIn.popup`. Runs the sign-in in the popup's own first-party context (so the OAuth state cookie lands there), waits for the completion page to post the session token back |
| `better-auth/client/plugins` | `customSessionClient` | `() => { id: "infer-server-plugin"; version: string; $InferServerPlugin: (A extends ...` | — |
| `better-auth/client/plugins` | `deviceAuthorizationClient` | `() => { id: "device-authorization"; version: string; $InferServerPlugin: { id: "dev...` | — |
| `better-auth/client/plugins` | `emailOTPClient` | `() => { id: "email-otp"; version: string; $InferServerPlugin: { id: "email-otp"; ve...` | — |
| `better-auth/client/plugins` | `encodeBackupCodes` | `(codes: string[], secret: any, options?: BackupCodeOptions \| undefined) => Promise<string>` | — |
| `better-auth/client/plugins` | `generateBackupCodes` | `(secret: any, options?: BackupCodeOptions \| undefined) => Promise<{ backupCodes: string[]; encryptedBackupCodes: string; }>` | — |
| `better-auth/client/plugins` | `getBackupCodes` | `(backupCodes: string, key: any, options?: BackupCodeOptions \| undefined) => Promise<string[] \| null>` | — |
| `better-auth/client/plugins` | `getStoredPopupToken` | `() => string \| null` | Reads the stored popup token (browser-only; null otherwise). |
| `better-auth/client/plugins` | `inferAdditionalFields` | `(schema?: S \| undefined) => { id: "additional-fields-client"; version: string; $InferServerPlugin: ((T ex...` | — |
| `better-auth/client/plugins` | `inferOrgAdditionalFields` | `(schema?: S \| undefined) => undefined extends S ? O extends Object ? O extends { session?: { fields?: { a...` | — |
| `better-auth/client/plugins` | `jwtClient` | `(options?: JwtClientOptions \| undefined) => { id: "better-auth-client"; version: string; $InferServerPlugin: { id: "jwt";...` | — |
| `better-auth/client/plugins` | `lastLoginMethodClient` | `(config?: LastLoginMethodClientConfig \| undefined) => { id: "last-login-method-client"; version: string; getActions(): { getLastUse...` | Client-side plugin to retrieve the last used login method |
| `better-auth/client/plugins` | `magicLinkClient` | `() => { id: "magic-link"; version: string; $InferServerPlugin: { id: "magic-link"; ...` | — |
| `better-auth/client/plugins` | `multiSessionClient` | `() => { id: "multi-session"; version: string; $InferServerPlugin: { id: "multi-sess...` | — |
| `better-auth/client/plugins` | `oauthPopupClient` | `() => { id: "oauth-popup"; version: string; $InferServerPlugin: { id: "oauth-popup"...` | Client plugin for popup OAuth sign-in. Adds `authClient.signIn.popup`. Pair with the server `oauthPopup` and `bearer` plugins. |
| `better-auth/client/plugins` | `oneTapClient` | `(options: GoogleOneTapOptions) => { id: "one-tap"; version: string; fetchPlugins: { id: string; name: string; h...` | — |
| `better-auth/client/plugins` | `oneTimeTokenClient` | `() => { id: "one-time-token"; version: string; $InferServerPlugin: { id: "one-time-...` | — |
| `better-auth/client/plugins` | `organizationClient` | `(options?: CO \| undefined) => { id: "organization"; version: string; $InferServerPlugin: OrganizationPlugin...` | — |
| `better-auth/client/plugins` | `otp2fa` | `(options?: OTPOptions \| undefined) => { id: "otp"; version: string; endpoints: { sendTwoFactorOTP: any; verifyTwoFa...` | The otp adapter is created from the totp adapter. |
| `better-auth/client/plugins` | `phoneNumberClient` | `() => { id: "phoneNumber"; version: string; $InferServerPlugin: { id: "phone-number...` | — |
| `better-auth/client/plugins` | `siweClient` | `() => { id: "siwe"; version: string; $InferServerPlugin: { id: "siwe"; version: str...` | — |
| `better-auth/client/plugins` | `totp2fa` | `(options?: TOTPOptions \| undefined) => { id: "totp"; version: string; endpoints: { generateTOTP: any; getTOTPURI: an...` | — |
| `better-auth/client/plugins` | `twoFactorClient` | `(options?: { twoFactorPage?: string \| undefined; onTwoFactorRedirect?: ((context: { twoFactorMetho...) => { id: "two-factor"; version: string; $InferServerPlugin: { id: "two-factor"; ...` | — |
| `better-auth/client/plugins` | `usernameClient` | `(options?: O \| undefined) => { id: "username"; version: string; $InferServerPlugin: O["displayUsername"] e...` | — |
| `better-auth/client/plugins` | `verifyBackupCode` | `(data: { backupCodes: string; code: string; }, key: any, options?: BackupCodeOptions \| undefined) => Promise<{ status: boolean; updated: null; } \| { status: boolean; updated: str...` | — |
| `better-auth` | `betterAuth` | `(options: Options & {}) => Auth<Options>` | Better Auth initializer for full mode (with Kysely) |
| `better-auth` | `generateGenericState` | `(c: GenericEndpointContext, stateData: { [x: string]: unknown; callbackURL: string; codeVerifier: string; expiresAt: number; e..., settings?: { cookieName: string; } \| undefined) => Promise<{ state: string; codeVerifier: string; }>` | — |
| `better-auth` | `generateIdTokenNonce` | `(provider: { requiresIdTokenNonce?: boolean \| undefined; }) => string \| undefined` | Mint the OIDC `nonce` for the redirect flow, or `undefined` when the provider does not require ID-token nonce binding. Every redirect entrypoint (social sign-in, account linking, I |
| `better-auth` | `generateState` | `(c: GenericEndpointContext, options?: GenerateStateOptions \| undefined) => Promise<{ state: string; codeVerifier: string; }>` | — |
| `better-auth` | `getBaseURL` | `(url?: string \| undefined, path?: string \| undefined, request?: Request \| undefined, loadEnv?: boolean \| undefined, trustedProxyHeaders?: boolean \| undefined) => string \| undefined` | — |
| `better-auth` | `getHost` | `(url: string) => string \| null` | — |
| `better-auth` | `getHostFromSource` | `(source: Request \| Headers, trustedProxyHeaders?: boolean \| undefined) => string \| null` | Extracts the host from a `Request` or `Headers`. Honors `x-forwarded-host` only when `trustedProxyHeaders` is enabled, then falls back to the `host` header and finally the request  |
| `better-auth` | `getOrigin` | `(url: string) => string \| null` | — |
| `better-auth` | `getProtocol` | `(url: string) => string \| null` | — |
| `better-auth` | `getProtocolFromSource` | `(source: Request \| Headers, configProtocol?: "http" \| "https" \| "auto" \| undefined, trustedProxyHeaders?: boolean \| undefined) => "http" \| "https"` | Extracts the protocol from a `Request` or `Headers`. Honors `x-forwarded-proto` only when `trustedProxyHeaders` is enabled, then falls back to the request URL, then to "https". |
| `better-auth` | `isDynamicBaseURLConfig` | `(config: any) => boolean` | Checks if the baseURL config is a dynamic config object |
| `better-auth` | `isRequestLike` | `(value: unknown) => boolean` | Check if a value is a `Request` - `instanceof`: works for native Request instances - `toString`: handles where instanceof check fails but the object is still a valid Request (e.g.  |
| `better-auth` | `matchesHostPattern` | `(host: string, pattern: string) => boolean` | Matches a hostname against a host pattern. Supports wildcard patterns like `*.vercel.app` or `preview-*.myapp.com`. |
| `better-auth` | `parseGenericState` | `(c: GenericEndpointContext, state: string \| undefined, settings?: { cookieName?: string \| undefined; skipStateCookieCheck?: boolean \| undefined; } \| unde...) => Promise<{ [x: string]: unknown; callbackURL: string; codeVerifier: string; ex...` | — |
| `better-auth` | `parseState` | `(c: GenericEndpointContext) => Promise<{ [x: string]: unknown; callbackURL: string; codeVerifier: string; ex...` | — |
| `better-auth` | `resolveBaseURL` | `(config: any, basePath: string, source?: Request \| Headers \| undefined, loadEnv?: boolean \| undefined, trustedProxyHeaders?: boolean \| undefined) => string \| undefined` | Resolves the base URL from any config type (static string or dynamic object). This is the main entry point for base URL resolution. |
| `better-auth` | `resolveDynamicBaseURL` | `(config: DynamicBaseURLConfig, source: Request \| Headers, basePath: string, trustedProxyHeaders?: boolean \| undefined) => string` | Resolves the base URL from a dynamic config based on the incoming request. Validates the derived host against the allowedHosts allowlist. |
| `better-auth` | `trimTrailingSlashes` | `(value: string) => string` | — |
| `better-auth` | `registry` | `() => $ZodRegistry<T, S>` | — |
| `better-auth` | `config` | `(newConfig?: Partial<$ZodConfig> \| undefined) => $ZodConfig` | — |
| `better-auth` | `memoizer` | `() => $ZodMemoizer` | The memoizer that gives containers cycle support. `zod` installs it by default; `zod/mini` opts in with `config({ memoizer: memoizer() })`. |
| `better-auth` | `clone` | `(inst: T, def?: T["_zod"]["def"] \| undefined, params?: { parent: boolean; } \| undefined) => T` | — |
| `better-auth` | `treeifyError` | `(error: $ZodError<T>) => $ZodErrorTree<T, string>` | — |
| `better-auth` | `prettifyError` | `(error: FailureResult) => string` | — |
| `better-auth` | `formatError` | `(error: $ZodError<T>) => $ZodFormattedError<T, string>` | — |
| `better-auth` | `flattenError` | `(error: $ZodError<T>) => _FlattenedError<T, string>` | — |

_Showing first 60 of 395 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `better-auth` | `ZodCompileAsyncError` | `(message?: string \| undefined) => ZodCompileAsyncError` | — | Raised when the schema contains async refinements or transforms. Surfaces only under `compile(schema, { strict: true })`. |
| `better-auth` | `ZodCompileUnsupportedError` | `(feature: string, islandable?: boolean \| undefined) => ZodCompileUnsupportedError` | `islandable` | Raised when the schema contains a feature whose semantics the fast path can't fully model. Both the shim in `zod/compile` and the default `compile()` fall back to the runtime parse |
| `better-auth` | `ZodISODateTime` | `(def: $ZodISODateTimeDef) => ZodISODateTime` | — | — |
| `better-auth` | `ZodISODate` | `(def: $ZodStringFormatDef<"date">) => ZodISODate` | — | — |
| `better-auth` | `ZodISOTime` | `(def: $ZodISOTimeDef) => ZodISOTime` | — | — |
| `better-auth` | `ZodISODuration` | `(def: $ZodStringFormatDef<"duration">) => ZodISODuration` | — | — |
| `better-auth` | `ZodType` | `(def: $ZodTypeDef) => ZodType<unknown, unknown, $ZodTypeInternals<unknown, unknown>>` | `Output`, `Input`, `Internals`, `def`, `type`, `~standard`, `toJSONSchema`, `check`, `with`, `clone`, `register`, `brand`, `parse`, `safeParse`, `parseAsync` | — |
| `better-auth` | `ZodString` | `(def: $ZodStringDef) => ZodString` | `email`, `url`, `jwt`, `emoji`, `guid`, `uuid`, `uuidv4`, `uuidv6`, `uuidv7`, `nanoid`, `cuid`, `cuid2`, `ulid`, `base64`, `base64url` | — |
| `better-auth` | `ZodStringFormat` | `(def: $ZodStringFormatDef<string>) => ZodStringFormat<string>` | `Format` | — |
| `better-auth` | `ZodEmail` | `(def: $ZodStringFormatDef<"email">) => ZodEmail` | — | — |
| `better-auth` | `ZodGUID` | `(def: $ZodStringFormatDef<"guid">) => ZodGUID` | — | — |
| `better-auth` | `ZodUUID` | `(def: $ZodUUIDDef) => ZodUUID` | — | — |
| `better-auth` | `ZodURL` | `(def: $ZodURLDef) => ZodURL` | — | — |
| `better-auth` | `ZodEmoji` | `(def: $ZodStringFormatDef<"emoji">) => ZodEmoji` | — | — |
| `better-auth` | `ZodNanoID` | `(def: $ZodNanoIDDef) => ZodNanoID` | — | — |
| `better-auth` | `ZodCUID` | `(def: $ZodStringFormatDef<"cuid">) => ZodCUID` | — | **DEPRECATED**: CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use {@link ZodCUID2} instead. See https://github.com/paralleldrive/cuid. |
| `better-auth` | `ZodCUID2` | `(def: $ZodStringFormatDef<"cuid2">) => ZodCUID2` | — | — |
| `better-auth` | `ZodULID` | `(def: $ZodStringFormatDef<"ulid">) => ZodULID` | — | — |
| `better-auth` | `ZodXID` | `(def: $ZodStringFormatDef<"xid">) => ZodXID` | — | — |
| `better-auth` | `ZodKSUID` | `(def: $ZodStringFormatDef<"ksuid">) => ZodKSUID` | — | — |
| `better-auth` | `ZodIPv4` | `(def: $ZodIPv4Def) => ZodIPv4` | — | — |
| `better-auth` | `ZodMAC` | `(def: $ZodMACDef) => ZodMAC` | — | — |
| `better-auth` | `ZodIPv6` | `(def: $ZodIPv6Def) => ZodIPv6` | — | — |
| `better-auth` | `ZodCIDRv4` | `(def: $ZodCIDRv4Def) => ZodCIDRv4` | — | — |
| `better-auth` | `ZodCIDRv6` | `(def: $ZodCIDRv6Def) => ZodCIDRv6` | — | — |
| `better-auth` | `ZodBase64` | `(def: $ZodStringFormatDef<"base64">) => ZodBase64` | — | — |
| `better-auth` | `ZodBase64URL` | `(def: $ZodStringFormatDef<"base64url">) => ZodBase64URL` | — | — |
| `better-auth` | `ZodE164` | `(def: $ZodStringFormatDef<"e164">) => ZodE164` | — | — |
| `better-auth` | `ZodCreditCard` | `(def: $ZodCreditCardDef) => ZodCreditCard` | — | — |
| `better-auth` | `ZodIBAN` | `(def: $ZodIBANDef) => ZodIBAN` | — | — |
| `better-auth` | `ZodJWT` | `(def: $ZodJWTDef) => ZodJWT` | — | — |
| `better-auth` | `ZodCustomStringFormat` | `(def: $ZodCustomStringFormatDef<string>) => ZodCustomStringFormat<string>` | `Format`, `~standard` | — |
| `better-auth` | `ZodNumber` | `(def: $ZodNumberDef) => ZodNumber` | — | — |
| `better-auth` | `ZodNumberFormat` | `(def: $ZodNumberFormatDef<$ZodNumberFormats>) => ZodNumberFormat<$ZodNumberFormats>` | `Format` | — |
| `better-auth` | `ZodBoolean` | `(def: $ZodBooleanDef) => ZodBoolean` | — | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `better-auth/client/plugins` | `ADMIN_ERROR_CODES` | `{ USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: import("@better-auth/core/utils/error-codes").RawError<"...` | — |
| `better-auth/client/plugins` | `ANONYMOUS_ERROR_CODES` | `{ FAILED_TO_CREATE_USER: import("@better-auth/core/utils/error-codes").RawError<"FAILED_TO_CREATE...` | — |
| `better-auth/client/plugins` | `EMAIL_OTP_ERROR_CODES` | `{ OTP_EXPIRED: import("@better-auth/core/utils/error-codes").RawError<"OTP_EXPIRED">; INVALID_OTP...` | — |
| `better-auth/client/plugins` | `MULTI_SESSION_ERROR_CODES` | `{ INVALID_SESSION_TOKEN: import("@better-auth/core/utils/error-codes").RawError<"INVALID_SESSION_...` | — |
| `better-auth/client/plugins` | `OAUTH_POPUP_ERROR_CODES` | `{ POPUP_SIGN_IN_FAILED: import("@better-auth/core/utils/error-codes").RawError<"POPUP_SIGN_IN_FAI...` | — |
| `better-auth/client/plugins` | `ORGANIZATION_ERROR_CODES` | `{ YOU_ARE_NOT_ALLOWED_TO_CREATE_A_NEW_ORGANIZATION: import("@better-auth/core/utils/error-codes")...` | — |
| `better-auth/client/plugins` | `PHONE_NUMBER_ERROR_CODES` | `{ OTP_EXPIRED: import("@better-auth/core/utils/error-codes").RawError<"OTP_EXPIRED">; INVALID_OTP...` | — |
| `better-auth/client/plugins` | `POPUP_TOKEN_STORAGE_KEY` | `"better-auth.popup_token"` | localStorage key the popup session token is persisted under. |
| `better-auth/client/plugins` | `TWO_FACTOR_ERROR_CODES` | `{ OTP_NOT_ENABLED: import("@better-auth/core/utils/error-codes").RawError<"OTP_NOT_ENABLED">; OTP...` | — |
| `better-auth/client/plugins` | `USERNAME_ERROR_CODES` | `{ EMAIL_NOT_VERIFIED: import("@better-auth/core/utils/error-codes").RawError<"EMAIL_NOT_VERIFIED"...` | — |
| `better-auth/client/plugins` | `defaultRolesSchema` | `z.ZodUnion<readonly [z.ZodEnum<{ admin: "admin"; member: "member"; owner: "owner"; }>, z.ZodArray...` | — |
| `better-auth/client/plugins` | `invitationSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; organizationId: z.ZodString; email: z.ZodString; rol...` | — |
| `better-auth/client/plugins` | `invitationStatus` | `z.ZodDefault<z.ZodEnum<{ pending: "pending"; accepted: "accepted"; rejected: "rejected"; canceled...` | — |
| `better-auth/client/plugins` | `memberSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; organizationId: z.ZodString; userId: z.ZodCoercedStr...` | — |
| `better-auth/client/plugins` | `organizationRoleSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; organizationId: z.ZodString; role: z.ZodString; perm...` | — |
| `better-auth/client/plugins` | `organizationSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; name: z.ZodString; slug: z.ZodString; logo: z.ZodOpt...` | — |
| `better-auth/client/plugins` | `popupBearerFetchPlugin` | `BetterFetchPlugin` | Attaches the popup token as a bearer header when embedded (where the cookie is partitioned), and clears it once the session ends so it can't be reused. |
| `better-auth/client/plugins` | `roleSchema` | `z.ZodString` | — |
| `better-auth/client/plugins` | `schema` | `{ user: { fields: { isAnonymous: { type: "boolean"; required: false; input: false; defaultValue: ...` | — |
| `better-auth/client/plugins` | `teamMemberSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; teamId: z.ZodString; userId: z.ZodString; createdAt:...` | — |
| `better-auth/client/plugins` | `teamSchema` | `z.ZodObject<{ id: z.ZodDefault<z.ZodString>; name: z.ZodString; organizationId: z.ZodString; crea...` | — |
| `better-auth` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `better-auth` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `better-auth` | `NEVER` | `never` | A special constant with type `never` |
| `better-auth` | `ZodIssueCode` | `{ readonly invalid_type: "invalid_type"; readonly too_big: "too_big"; readonly too_small: "too_sm...` | **DEPRECATED**: Use the raw string literal codes instead, e.g. "invalid_type". |
| `better-auth/api` | `accountInfo` | `any` | — |
| `better-auth/api` | `callbackOAuth` | `any` | — |
| `better-auth/api` | `changeEmail` | `any` | — |
| `better-auth/api` | `changePassword` | `any` | — |
| `better-auth/api` | `deleteUser` | `any` | — |
| `better-auth/api` | `deleteUserCallback` | `any` | — |
| `better-auth/api` | `error` | `any` | — |
| `better-auth/api` | `formCsrfMiddleware` | `any` | Middleware for CSRF protection using Fetch Metadata headers. This prevents cross-site navigation login attacks while supporting progressive enhancement. |
| `better-auth/api` | `freshSessionMiddleware` | `any` | This middleware forces the endpoint to require a valid session, as well as making sure the session is fresh before proceeding. Session freshness check will be skipped if the sessio |
| `better-auth/api` | `getAccessToken` | `any` | — |
| `better-auth/api` | `linkSocialAccount` | `any` | — |
| `better-auth/api` | `listUserAccounts` | `any` | — |
| `better-auth/api` | `ok` | `any` | — |
| `better-auth/api` | `originCheckMiddleware` | `any` | A middleware to validate callbackURL and origin against trustedOrigins. Also handles CSRF protection using Fetch Metadata for first-login scenarios. |
| `better-auth/api` | `refreshToken` | `any` | — |
| `better-auth/api` | `requestOnlySessionMiddleware` | `any` | This middleware allows you to call the endpoint on the client if session is valid. However, if called on the server, no session is required. |
| `better-auth/api` | `requestPasswordReset` | `any` | — |
| `better-auth/api` | `requestPasswordResetCallback` | `any` | — |
| `better-auth/api` | `resetPassword` | `any` | — |
| `better-auth/api` | `revokeOtherSessions` | `any` | — |
| `better-auth/api` | `revokeSession` | `any` | revoke a single session |
| `better-auth/api` | `revokeSessions` | `any` | revoke all user sessions |
| `better-auth/api` | `sendVerificationEmail` | `any` | — |
| `better-auth/api` | `sensitiveSessionMiddleware` | `any` | This middleware forces the endpoint to require a valid authoritative session. This should be used for sensitive operations like password changes, account deletion, etc. |
| `better-auth/api` | `sessionMiddleware` | `any` | The middleware forces the endpoint to require a valid session. |

_Showing first 50 of 93 exported variables/components._

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `better-auth/react` | `ReactAuthClient` | React client returned by `createAuthClient`. |
| `better-auth/react` | `ExtractPluginField` | Extracts a Record-typed field from a plugin, guarding against `any`. |
| `better-auth/react` | `HasRequiredKeys` | — |
| `better-auth/react` | `InferPluginFieldFromTuple` | Walks a plugin tuple with tail-recursive accumulator (TS 4.5+), extracting and intersecting the given field from each element. |
| `better-auth/react` | `IsAny` | — |
| `better-auth/react` | `OverrideMerge` | Object merge replacing `Base`'s keys with `Override`'s. The naive `Omit<Base, keyof Override> & Override` form breaks under generics. |
| `better-auth/react` | `Prettify` | — |
| `better-auth/react` | `PrettifyDeep` | — |
| `better-auth/react` | `RequiredKeysOf` | — |
| `better-auth/react` | `StripEmptyObjects` | — |
| `better-auth/react` | `UnionToIntersection` | — |
| `better-auth/client/plugins` | `AdminClientOptions` | — |
| `better-auth/client/plugins` | `AdminOptions` | — |
| `better-auth/client/plugins` | `AnonymousOptions` | — |
| `better-auth/client/plugins` | `AnonymousSession` | — |
| `better-auth/client/plugins` | `BackupCodeOptions` | — |
| `better-auth/client/plugins` | `ExtractPluginField` | Extracts a Record-typed field from a plugin, guarding against `any`. |
| `better-auth/client/plugins` | `FieldAttributeToObject` | Converts a Record<string, DBFieldAttribute> to an object type with keys and value types inferred from DBFieldAttribute["type"]. |
| `better-auth/client/plugins` | `GoogleOneTapActionOptions` | — |
| `better-auth/client/plugins` | `GoogleOneTapOptions` | — |
| `better-auth/client/plugins` | `GsiButtonConfiguration` | — |
| `better-auth/client/plugins` | `HasRequiredKeys` | — |
| `better-auth/client/plugins` | `InferAdminRolesFromOption` | — |
| `better-auth/client/plugins` | `InferInvitation` | — |
| `better-auth/client/plugins` | `InferMember` | — |
| `better-auth/client/plugins` | `InferOrganization` | — |
| `better-auth/client/plugins` | `InferOrganizationRolesFromOption` | — |
| `better-auth/client/plugins` | `InferOrganizationZodRolesFromOption` | — |
| `better-auth/client/plugins` | `InferPluginFieldFromTuple` | Walks a plugin tuple with tail-recursive accumulator (TS 4.5+), extracting and intersecting the given field from each element. |
| `better-auth/client/plugins` | `InferTeam` | — |
| `better-auth/client/plugins` | `Invitation` | — |
| `better-auth/client/plugins` | `InvitationInput` | — |
| `better-auth/client/plugins` | `InvitationStatus` | — |
| `better-auth/client/plugins` | `IsAny` | — |
| `better-auth/client/plugins` | `JWKOptions` | Asymmetric (JWS) Supported. |
| `better-auth/client/plugins` | `JWSAlgorithms` | — |
| `better-auth/client/plugins` | `Jwk` | — |
| `better-auth/client/plugins` | `JwtOptions` | — |
| `better-auth/client/plugins` | `LastLoginMethodClientConfig` | Configuration for the client-side last login method plugin |
| `better-auth/client/plugins` | `Member` | — |
| `better-auth/client/plugins` | `MemberInput` | — |
| `better-auth/client/plugins` | `MultiSessionConfig` | — |
| `better-auth/client/plugins` | `OTPOptions` | — |
| `better-auth/client/plugins` | `OneTimeTokenOptions` | — |
| `better-auth/client/plugins` | `Organization` | — |

_Showing first 45 of 426 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`cuid`** (`better-auth`): CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use {@link cuid2`z.cuid2()`} instead. See https://github.com/paralleldrive/cuid.
- **`nativeEnum`** (`better-auth`): This API has been merged into `z.enum()`. Use `z.enum()` instead. ```ts enum Colors { red, green, blue } z.enum(Colors); ```
- **`ZodType.isOptional`** (`better-auth`): Try safe-parsing `undefined` (this is what `isOptional` does internally): ```ts const schema = z.string().optional(); const isOptional = schema.safeParse(undefined).success; // true ```
- **`ZodType.isNullable`** (`better-auth`): Try safe-parsing `null` (this is what `isNullable` does internally): ```ts const schema = z.string().nullable(); const isNullable = schema.safeParse(null).success; // true ```
- **`ZodString.email`** (`better-auth`): Use `z.email()` instead.
- **`ZodString.url`** (`better-auth`): Use `z.url()` instead.
- **`ZodString.jwt`** (`better-auth`): Use `z.jwt()` instead.
- **`ZodString.emoji`** (`better-auth`): Use `z.emoji()` instead.
- **`ZodString.guid`** (`better-auth`): Use `z.guid()` instead.
- **`ZodString.uuid`** (`better-auth`): Use `z.uuid()` instead.
- **`ZodString.uuidv4`** (`better-auth`): Use `z.uuid()` instead.
- **`ZodString.uuidv6`** (`better-auth`): Use `z.uuid()` instead.
- **`ZodString.uuidv7`** (`better-auth`): Use `z.uuid()` instead.
- **`ZodString.nanoid`** (`better-auth`): Use `z.nanoid()` instead.
- **`ZodString.cuid`** (`better-auth`): CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use `z.cuid2()` instead. See https://github.com/paralleldrive/cuid.
- **`ZodString.cuid2`** (`better-auth`): Use `z.cuid2()` instead.
- **`ZodString.ulid`** (`better-auth`): Use `z.ulid()` instead.
- **`ZodString.base64`** (`better-auth`): Use `z.base64()` instead.
- **`ZodString.base64url`** (`better-auth`): Use `z.base64url()` instead.
- **`ZodString.xid`** (`better-auth`): Use `z.xid()` instead.
- **`ZodString.ksuid`** (`better-auth`): Use `z.ksuid()` instead.
- **`ZodString.ipv4`** (`better-auth`): Use `z.ipv4()` instead.
- **`ZodString.ipv6`** (`better-auth`): Use `z.ipv6()` instead.
- **`ZodString.cidrv4`** (`better-auth`): Use `z.cidrv4()` instead.
- **`ZodString.cidrv6`** (`better-auth`): Use `z.cidrv6()` instead.
