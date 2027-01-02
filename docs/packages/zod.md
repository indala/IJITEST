# `zod`

- **Installed Version**: `4.6.7` (`package.json` range: `^4.6.7`)
- **Dependency Type**: `dependency`
- **Description**: TypeScript-first schema declaration and validation library with static type inference
- **License**: `MIT`
- **Homepage**: https://zod.dev
- **Project Usage**: Imported in **6** file(s)

## Package Entrypoints & Exports

- **Main**: `./index.cjs`
- **Module (ESM)**: `./index.js`
- **Types**: `./index.d.cts`
- **Export Subpaths**: `zod/package.json`, `zod`, `zod/mini`, `zod/compile`, `zod/locales`, `zod/v3`, `zod/v4`, `zod/v4-mini`, `zod/v4/mini`, `zod/v4/core`, `zod/v4/locales`, `zod/v4/locales/*`

## Usage in This Repository

- **Imported Subpaths**: `zod`
- **Files**:
  - `src/actions/reviewer.ts`
  - `src/actions/submit-paper.ts`
  - `src/db/validation.ts`
  - `src/features/submissions/schemas/submission.schema.ts`
  - `src/lib/storage-service-client.ts`
  - `src/lib/validations/contact.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/actions/reviewer.ts` | `zod` | `"server-only" import { z }` |
| `src/actions/submit-paper.ts` | `zod` | `{ z }` |
| `src/db/validation.ts` | `zod` | `{ users, userProfiles, submissions, submissionVersions, submissionAuthors, applications, c` |
| `src/features/submissions/schemas/submission.schema.ts` | `zod` | `* as z` |
| `src/lib/storage-service-client.ts` | `zod` | `{ z }` |
| `src/lib/validations/contact.ts` | `zod` | `{ z }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `zod` | `registry` | `() => $ZodRegistry<T, S>` | — |
| `zod` | `config` | `(newConfig?: Partial<$ZodConfig> \| undefined) => $ZodConfig` | — |
| `zod` | `memoizer` | `() => $ZodMemoizer` | The memoizer that gives containers cycle support. `zod` installs it by default; `zod/mini` opts in with `config({ memoizer: memoizer() })`. |
| `zod` | `clone` | `(inst: T, def?: T["_zod"]["def"] \| undefined, params?: { parent: boolean; } \| undefined) => T` | — |
| `zod` | `treeifyError` | `(error: $ZodError<T>) => $ZodErrorTree<T, string>` | — |
| `zod` | `prettifyError` | `(error: FailureResult) => string` | — |
| `zod` | `formatError` | `(error: $ZodError<T>) => $ZodFormattedError<T, string>` | — |
| `zod` | `flattenError` | `(error: $ZodError<T>) => _FlattenedError<T, string>` | — |
| `zod` | `toZod` | `() => <S extends schemas.$ZodType>(schema: ToZodEqual<S["_zod"]["output"], T> exten...` | — |
| `zod` | `compile` | `(schema: T, options?: CompileOptions \| undefined) => T` | AOT-compile a Zod schema. Returns a clone whose `_zod.run` calls a generated fast path first and falls back to the original runtime parser on failure. - Forward direction only. Bac |
| `zod` | `withParser` | `(schema: T, parser: (input: unknown) => typeof INVALID \| output<T>) => T` | Install an already-generated parser as a schema's fast path. Returns a clone; the original is unchanged. The parser takes the input and returns the parsed value, or `INVALID` to ha |
| `zod` | `getDiscriminatedOption` | `(union: $ZodDiscriminatedUnion<Options, Disc>, value: V) => $DiscriminatedOption<Options, Disc, V>` | Returns the option whose discriminator claims `value`, or throws if ambiguous. |
| `zod` | `toJSONSchema` | `(schema: T, params?: ToJSONSchemaParams \| undefined) => ZodStandardJSONSchemaPayload<T>` | — |
| `zod` | `fromJSONSchema` | `(schema: boolean \| JSONSchema, params?: FromJSONSchemaParams \| undefined) => ZodType<unknown, unknown, $ZodTypeInternals<unknown, unknown>>` | Converts a JSON Schema to a Zod schema. This function should be considered semi-experimental. It's behavior is liable to change. |
| `zod` | `deepPartial` | `(schema: T) => DeepPartial<T>` | Returns a copy of the schema with every nested object's properties made optional. |
| `zod` | `input` | `(schema: T) => ZodType<input<T>, input<T>, $ZodTypeInternals<input<T>, input<T>>>` | Returns a copy of the schema with every pipe replaced by its input side. A codec's checks are dropped: they constrain the decoded value the input side never produces. |
| `zod` | `output` | `(schema: T) => ZodType<output<T>, output<T>, $ZodTypeInternals<output<T>, output<T>>>` | Returns a copy of the schema with every pipe replaced by its output side, carrying over the pipe's own checks. |
| `zod` | `string` | `(params?: string \| $ZodStringParams \| undefined) => ZodString` | — |
| `zod` | `email` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodEmail` | — |
| `zod` | `guid` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodGUID` | — |
| `zod` | `uuid` | `(params?: string \| { abort?: boolean \| undefined; version?: "v1" \| "v2" \| "v3" \| "v4" \| "v5" \| "v...) => ZodUUID` | — |
| `zod` | `uuidv4` | `(params?: string \| { abort?: boolean \| undefined; version?: "v1" \| "v2" \| "v3" \| "v4" \| "v5" \| "v...) => ZodUUID` | — |
| `zod` | `uuidv6` | `(params?: string \| { abort?: boolean \| undefined; version?: "v1" \| "v2" \| "v3" \| "v4" \| "v5" \| "v...) => ZodUUID` | — |
| `zod` | `uuidv7` | `(params?: string \| { abort?: boolean \| undefined; version?: "v1" \| "v2" \| "v3" \| "v4" \| "v5" \| "v...) => ZodUUID` | — |
| `zod` | `url` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; hostname?: RegExp...) => ZodURL` | — |
| `zod` | `httpUrl` | `(params?: string \| Omit<{ abort?: boolean \| undefined; pattern?: RegExp \| undefined; hostname?: R...) => ZodURL` | — |
| `zod` | `emoji` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodEmoji` | — |
| `zod` | `nanoid` | `(params?: string \| { length?: number \| undefined; abort?: boolean \| undefined; error?: string \| $...) => ZodNanoID` | — |
| `zod` | `cuid` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodCUID` | **DEPRECATED**: CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use {@link cuid2`z.cuid2()`} instead. See https://github.com/paralleldrive/cuid. |
| `zod` | `cuid2` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodCUID2` | — |
| `zod` | `ulid` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodULID` | — |
| `zod` | `xid` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodXID` | — |
| `zod` | `ksuid` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodKSUID` | — |
| `zod` | `ipv4` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodIPv4` | — |
| `zod` | `mac` | `(params?: string \| { abort?: boolean \| undefined; delimiter?: string \| undefined; error?: string ...) => ZodMAC` | — |
| `zod` | `ipv6` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodIPv6` | — |
| `zod` | `cidrv4` | `(params?: string \| { abort?: boolean \| undefined; version?: "v4" \| undefined; error?: string \| $Z...) => ZodCIDRv4` | — |
| `zod` | `cidrv6` | `(params?: string \| { abort?: boolean \| undefined; version?: "v6" \| undefined; error?: string \| $Z...) => ZodCIDRv6` | — |
| `zod` | `base64` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodBase64` | — |
| `zod` | `base64url` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodBase64URL` | — |
| `zod` | `e164` | `(params?: string \| { abort?: boolean \| undefined; pattern?: RegExp \| undefined; error?: string \| ...) => ZodE164` | — |
| `zod` | `creditCard` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodCreditCard` | — |
| `zod` | `iban` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodIBAN` | — |
| `zod` | `jwt` | `(params?: string \| { abort?: boolean \| undefined; alg?: JWTAlgorithm \| undefined; error?: string ...) => ZodJWT` | — |
| `zod` | `stringFormat` | `(format: Format, fnOrRegex: RegExp \| ((arg: string) => unknown), _params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodCustomStringFormat<Format>` | — |
| `zod` | `hostname` | `(_params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodCustomStringFormat<"hostname">` | — |
| `zod` | `hex` | `(_params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodCustomStringFormat<"hex">` | — |
| `zod` | `currencyCode` | `(_params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodCustomStringFormat<"currency_code">` | — |
| `zod` | `hash` | `(alg: Alg, params?: ({ enc?: Enc \| undefined; } & { abort?: boolean \| undefined; error?: string \| $ZodError...) => ZodCustomStringFormat<`${Alg}_${Enc}`>` | — |
| `zod` | `number` | `(params?: string \| $ZodNumberParams \| undefined) => ZodNumber` | — |
| `zod` | `int` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodInt` | — |
| `zod` | `float32` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodFloat32` | — |
| `zod` | `float64` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodFloat64` | — |
| `zod` | `int32` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodInt32` | — |
| `zod` | `uint32` | `(params?: string \| { abort?: boolean \| undefined; error?: string \| $ZodErrorMap<NonNullable<$ZodI...) => ZodUInt32` | — |
| `zod` | `boolean` | `(params?: string \| { error?: string \| $ZodErrorMap<$ZodIssueInvalidType<unknown>> \| undefined; me...) => ZodBoolean` | — |
| `zod` | `bigint` | `(params?: string \| { coerce?: boolean \| undefined; error?: string \| $ZodErrorMap<$ZodIssueInvalid...) => ZodBigInt` | — |
| `zod` | `int64` | `(params?: string \| { abort?: boolean \| undefined; when?: ((payload: ParsePayload<unknown>) => boo...) => ZodInt64` | — |
| `zod` | `uint64` | `(params?: string \| { abort?: boolean \| undefined; when?: ((payload: ParsePayload<unknown>) => boo...) => ZodUInt64` | — |
| `zod` | `symbol` | `(params?: string \| { error?: string \| $ZodErrorMap<$ZodIssueInvalidType<unknown>> \| undefined; me...) => ZodSymbol` | — |

_Showing first 60 of 1055 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `zod` | `ZodCompileAsyncError` | `(message?: string \| undefined) => ZodCompileAsyncError` | — | Raised when the schema contains async refinements or transforms. Surfaces only under `compile(schema, { strict: true })`. |
| `zod` | `ZodCompileUnsupportedError` | `(feature: string, islandable?: boolean \| undefined) => ZodCompileUnsupportedError` | `islandable` | Raised when the schema contains a feature whose semantics the fast path can't fully model. Both the shim in `zod/compile` and the default `compile()` fall back to the runtime parse |
| `zod` | `ZodISODateTime` | `(def: $ZodISODateTimeDef) => ZodISODateTime` | — | — |
| `zod` | `ZodISODate` | `(def: $ZodStringFormatDef<"date">) => ZodISODate` | — | — |
| `zod` | `ZodISOTime` | `(def: $ZodISOTimeDef) => ZodISOTime` | — | — |
| `zod` | `ZodISODuration` | `(def: $ZodStringFormatDef<"duration">) => ZodISODuration` | — | — |
| `zod` | `ZodType` | `(def: $ZodTypeDef) => ZodType<unknown, unknown, $ZodTypeInternals<unknown, unknown>>` | `Output`, `Input`, `Internals`, `def`, `type`, `~standard`, `toJSONSchema`, `check`, `with`, `clone`, `register`, `brand`, `parse`, `safeParse`, `parseAsync` | — |
| `zod` | `ZodString` | `(def: $ZodStringDef) => ZodString` | `email`, `url`, `jwt`, `emoji`, `guid`, `uuid`, `uuidv4`, `uuidv6`, `uuidv7`, `nanoid`, `cuid`, `cuid2`, `ulid`, `base64`, `base64url` | — |
| `zod` | `ZodStringFormat` | `(def: $ZodStringFormatDef<string>) => ZodStringFormat<string>` | `Format` | — |
| `zod` | `ZodEmail` | `(def: $ZodStringFormatDef<"email">) => ZodEmail` | — | — |
| `zod` | `ZodGUID` | `(def: $ZodStringFormatDef<"guid">) => ZodGUID` | — | — |
| `zod` | `ZodUUID` | `(def: $ZodUUIDDef) => ZodUUID` | — | — |
| `zod` | `ZodURL` | `(def: $ZodURLDef) => ZodURL` | — | — |
| `zod` | `ZodEmoji` | `(def: $ZodStringFormatDef<"emoji">) => ZodEmoji` | — | — |
| `zod` | `ZodNanoID` | `(def: $ZodNanoIDDef) => ZodNanoID` | — | — |
| `zod` | `ZodCUID` | `(def: $ZodStringFormatDef<"cuid">) => ZodCUID` | — | **DEPRECATED**: CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use {@link ZodCUID2} instead. See https://github.com/paralleldrive/cuid. |
| `zod` | `ZodCUID2` | `(def: $ZodStringFormatDef<"cuid2">) => ZodCUID2` | — | — |
| `zod` | `ZodULID` | `(def: $ZodStringFormatDef<"ulid">) => ZodULID` | — | — |
| `zod` | `ZodXID` | `(def: $ZodStringFormatDef<"xid">) => ZodXID` | — | — |
| `zod` | `ZodKSUID` | `(def: $ZodStringFormatDef<"ksuid">) => ZodKSUID` | — | — |
| `zod` | `ZodIPv4` | `(def: $ZodIPv4Def) => ZodIPv4` | — | — |
| `zod` | `ZodMAC` | `(def: $ZodMACDef) => ZodMAC` | — | — |
| `zod` | `ZodIPv6` | `(def: $ZodIPv6Def) => ZodIPv6` | — | — |
| `zod` | `ZodCIDRv4` | `(def: $ZodCIDRv4Def) => ZodCIDRv4` | — | — |
| `zod` | `ZodCIDRv6` | `(def: $ZodCIDRv6Def) => ZodCIDRv6` | — | — |
| `zod` | `ZodBase64` | `(def: $ZodStringFormatDef<"base64">) => ZodBase64` | — | — |
| `zod` | `ZodBase64URL` | `(def: $ZodStringFormatDef<"base64url">) => ZodBase64URL` | — | — |
| `zod` | `ZodE164` | `(def: $ZodStringFormatDef<"e164">) => ZodE164` | — | — |
| `zod` | `ZodCreditCard` | `(def: $ZodCreditCardDef) => ZodCreditCard` | — | — |
| `zod` | `ZodIBAN` | `(def: $ZodIBANDef) => ZodIBAN` | — | — |
| `zod` | `ZodJWT` | `(def: $ZodJWTDef) => ZodJWT` | — | — |
| `zod` | `ZodCustomStringFormat` | `(def: $ZodCustomStringFormatDef<string>) => ZodCustomStringFormat<string>` | `Format`, `~standard` | — |
| `zod` | `ZodNumber` | `(def: $ZodNumberDef) => ZodNumber` | — | — |
| `zod` | `ZodNumberFormat` | `(def: $ZodNumberFormatDef<$ZodNumberFormats>) => ZodNumberFormat<$ZodNumberFormats>` | `Format` | — |
| `zod` | `ZodBoolean` | `(def: $ZodBooleanDef) => ZodBoolean` | — | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `zod` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `zod` | `NEVER` | `never` | A special constant with type `never` |
| `zod` | `ZodIssueCode` | `{ readonly invalid_type: "invalid_type"; readonly too_big: "too_big"; readonly too_small: "too_sm...` | **DEPRECATED**: Use the raw string literal codes instead, e.g. "invalid_type". |
| `zod/mini` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod/mini` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `zod/mini` | `NEVER` | `never` | A special constant with type `never` |
| `zod/v3` | `EMPTY_PATH` | `ParsePath` | — |
| `zod/v3` | `late` | `{ object: <Shape extends ZodRawShape>(shape: () => Shape, params?: RawCreateParams) => ZodObject<...` | — |
| `zod/v3` | `coerce` | `{ string: (typeof ZodString)["create"]; number: (typeof ZodNumber)["create"]; boolean: (typeof Zo...` | — |
| `zod/v3` | `NEVER` | `never` | — |
| `zod/v4` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod/v4` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `zod/v4` | `NEVER` | `never` | A special constant with type `never` |
| `zod/v4` | `ZodIssueCode` | `{ readonly invalid_type: "invalid_type"; readonly too_big: "too_big"; readonly too_small: "too_sm...` | **DEPRECATED**: Use the raw string literal codes instead, e.g. "invalid_type". |
| `zod/v4-mini` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod/v4-mini` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `zod/v4-mini` | `NEVER` | `never` | A special constant with type `never` |
| `zod/v4/mini` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod/v4/mini` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |
| `zod/v4/mini` | `NEVER` | `never` | A special constant with type `never` |
| `zod/v4/core` | `NEVER` | `never` | A special constant with type `never` |
| `zod/v4/core` | `globalConfig` | `$ZodConfig` | — |
| `zod/v4/core` | `URL_BAD_FORMAT` | `1` | The `://` guard rejected the input before the URL constructor saw it. |
| `zod/v4/core` | `URL_UNPARSEABLE` | `2` | The URL parser rejected the input. |
| `zod/v4/core` | `base64Charset` | `RegExp` | — |
| `zod/v4/core` | `base64urlCharset` | `RegExp` | — |
| `zod/v4/core` | `version` | `{ readonly major: 4; readonly minor: 6; readonly patch: number; }` | — |
| `zod/v4/core` | `globalRegistry` | `$ZodRegistry<GlobalMeta, $ZodType<unknown, unknown, import("./schemas.cjs").$ZodTypeInternals<unk...` | — |
| `zod/v4/core` | `TimePrecision` | `{ readonly Any: null; readonly Minute: -1; readonly Second: 0; readonly Millisecond: 3; readonly ...` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `zod` | `infer` | — |
| `zod` | `JSONType` | — |
| `zod` | `CompileOptions` | — |
| `zod` | `GlobalMeta` | — |
| `zod` | `$output` | `toString`, `valueOf`, `description`, `__@toPrimitive@107424`, `__@toStringTag@107426` |
| `zod` | `$input` | `toString`, `valueOf`, `description`, `__@toPrimitive@107424`, `__@toStringTag@107426` |
| `zod` | `$brand` | `toString`, `valueOf`, `description`, `__@toPrimitive@107424`, `__@toStringTag@107426` |
| `zod` | `INVALID` | `toString`, `valueOf`, `description`, `__@toPrimitive@107424`, `__@toStringTag@107426` |
| `zod` | `ZodCoercedString` | — |
| `zod` | `ZodCoercedNumber` | — |
| `zod` | `ZodCoercedBigInt` | — |
| `zod` | `ZodCoercedBoolean` | — |
| `zod` | `ZodCoercedDate` | — |
| `zod` | `ZodStandardSchemaWithJSON` | — |
| `zod` | `ZodInt` | — |
| `zod` | `ZodFloat32` | — |
| `zod` | `ZodFloat64` | — |
| `zod` | `ZodInt32` | — |
| `zod` | `ZodUInt32` | — |
| `zod` | `ZodInt64` | — |
| `zod` | `ZodUInt64` | — |
| `zod` | `SafeExtendShape` | — |
| `zod` | `ZodJSONSchemaInternals` | — |
| `zod` | `ZodJSONSchema` | — |
| `zod` | `RefinementCtx` | — |
| `zod` | `ZodIssue` | — |
| `zod` | `ZodFlattenedError` | — |
| `zod` | `ZodFormattedError` | — |
| `zod` | `ZodErrorMap` | — |
| `zod` | `IssueData` | — |
| `zod` | `ZodSafeParseResult` | — |
| `zod` | `ZodSafeParseSuccess` | — |
| `zod` | `ZodSafeParseError` | — |
| `zod` | `TypeOf` | — |
| `zod` | `Infer` | — |
| `zod` | `ZodFirstPartySchemaTypes` | — |
| `zod` | `inferFlattenedErrors` | — |
| `zod` | `inferFormattedError` | — |
| `zod` | `BRAND` | Use `z.$brand` instead |
| `zod` | `ZodTypeAny` | — |
| `zod` | `ZodSchema` | — |
| `zod` | `Schema` | — |
| `zod` | `ZodRawShape` | Included for Zod 3 compatibility |
| `zod` | `ZodFirstPartyTypeKind` | — |
| `zod/mini` | `infer` | — |

_Showing first 45 of 735 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`cuid`** (`zod`): CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use {@link cuid2`z.cuid2()`} instead. See https://github.com/paralleldrive/cuid.
- **`nativeEnum`** (`zod`): This API has been merged into `z.enum()`. Use `z.enum()` instead. ```ts enum Colors { red, green, blue } z.enum(Colors); ```
- **`ZodType.isOptional`** (`zod`): Try safe-parsing `undefined` (this is what `isOptional` does internally): ```ts const schema = z.string().optional(); const isOptional = schema.safeParse(undefined).success; // true ```
- **`ZodType.isNullable`** (`zod`): Try safe-parsing `null` (this is what `isNullable` does internally): ```ts const schema = z.string().nullable(); const isNullable = schema.safeParse(null).success; // true ```
- **`ZodString.email`** (`zod`): Use `z.email()` instead.
- **`ZodString.url`** (`zod`): Use `z.url()` instead.
- **`ZodString.jwt`** (`zod`): Use `z.jwt()` instead.
- **`ZodString.emoji`** (`zod`): Use `z.emoji()` instead.
- **`ZodString.guid`** (`zod`): Use `z.guid()` instead.
- **`ZodString.uuid`** (`zod`): Use `z.uuid()` instead.
- **`ZodString.uuidv4`** (`zod`): Use `z.uuid()` instead.
- **`ZodString.uuidv6`** (`zod`): Use `z.uuid()` instead.
- **`ZodString.uuidv7`** (`zod`): Use `z.uuid()` instead.
- **`ZodString.nanoid`** (`zod`): Use `z.nanoid()` instead.
- **`ZodString.cuid`** (`zod`): CUID v1 is deprecated by its authors due to information leakage (timestamps embedded in the id). Use `z.cuid2()` instead. See https://github.com/paralleldrive/cuid.
- **`ZodString.cuid2`** (`zod`): Use `z.cuid2()` instead.
- **`ZodString.ulid`** (`zod`): Use `z.ulid()` instead.
- **`ZodString.base64`** (`zod`): Use `z.base64()` instead.
- **`ZodString.base64url`** (`zod`): Use `z.base64url()` instead.
- **`ZodString.xid`** (`zod`): Use `z.xid()` instead.
- **`ZodString.ksuid`** (`zod`): Use `z.ksuid()` instead.
- **`ZodString.ipv4`** (`zod`): Use `z.ipv4()` instead.
- **`ZodString.ipv6`** (`zod`): Use `z.ipv6()` instead.
- **`ZodString.cidrv4`** (`zod`): Use `z.cidrv4()` instead.
- **`ZodString.cidrv6`** (`zod`): Use `z.cidrv6()` instead.
