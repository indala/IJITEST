# `@hookform/resolvers`

- **Installed Version**: `7.0.29` (`package.json` range: `^7.0.29`)
- **Dependency Type**: `dependency`
- **Description**: React Hook Form validation resolvers: Yup, Joi, Superstruct, Zod, Vest, Class Validator, io-ts, Nope, computed-types, TypeBox, arktype, Typanion, Effect-TS and VineJS
- **License**: `MIT`
- **Homepage**: https://react-hook-form.com
- **Project Usage**: Imported in **2** file(s)

## Package Entrypoints & Exports

- **Main**: `dist/resolvers.js`
- **Module (ESM)**: `dist/resolvers.module.js`
- **Types**: `dist/index.d.ts`
- **Export Subpaths**: `@hookform/resolvers`, `@hookform/resolvers/zod`, `@hookform/resolvers/typebox`, `@hookform/resolvers/yup`, `@hookform/resolvers/joi`, `@hookform/resolvers/vest`, `@hookform/resolvers/superstruct`, `@hookform/resolvers/class-validator`, `@hookform/resolvers/io-ts`, `@hookform/resolvers/nope`, `@hookform/resolvers/computed-types`, `@hookform/resolvers/typanion`, `@hookform/resolvers/ajv`, `@hookform/resolvers/arktype`, `@hookform/resolvers/valibot`, `@hookform/resolvers/typeschema`, `@hookform/resolvers/effect-ts`, `@hookform/resolvers/vine`, `@hookform/resolvers/fluentvalidation-ts`, `@hookform/resolvers/standard-schema`
- **Peer Dependencies**: `@standard-schema/spec@^1.0.0`, `@vinejs/vine@^2.0.0 || ^3.0.0 || ^4.0.0`, `ajv@^8.12.0`, `ajv-errors@^3.0.0`, `ajv-formats@^2.1.1 || ^3.0.0`, `arktype@^2.0.0 || ^3.0.0`, `ata-validator@^1.23.0 || ^2.0.0-0`, `class-transformer@>=0.4.0`, `class-validator@>=0.12.0`, `computed-types@^1.0.0`, `effect@^4.0.0`, `fluentvalidation-ts@^3.0.0 || ^4.0.0 || ^5.0.0`, `fp-ts@^2.7.0`, `io-ts@^2.0.0`, `joi@^17.0.0 || ^18.0.0`, `nope-validator@>=0.12.0`, `react-hook-form@^7.55.0`, `superstruct@>=0.12.0`, `typanion@^3.3.2`, `typebox@^1.0.0`, `valibot@>=0.31.0 || ^1.0.0-beta.4 || ^1.0.0-rc`, `vest@>=6.0.0`, `yup@^1.0.0`, `zod@^3.25.0 || ^4.0.0`

## Usage in This Repository

- **Imported Subpaths**: `@hookform/resolvers/zod`
- **Files**:
  - `src/features/contact/components/ContactForm.tsx`
  - `src/features/submissions/components/SubmissionForm.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/features/contact/components/ContactForm.tsx` | `@hookform/resolvers/zod` | `{ zodResolver }` |
| `src/features/submissions/components/SubmissionForm.tsx` | `@hookform/resolvers/zod` | `{ zodResolver }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@hookform/resolvers/zod` | `zodResolver` | `(schema: T, schemaOptions?: ParseContext<$ZodIssue> \| undefined, resolverOptions?: NonRawResolverOptions \| undefined) => Resolver<input<T>, Context, output<T>>` | — |
| `@hookform/resolvers` | `toNestErrors` | `(errors: FieldErrors, options: ResolverOptions<TFieldValues>) => FieldErrors<TFieldValues>` | — |
| `@hookform/resolvers` | `validateFieldsNatively` | `(errors: FieldErrors, options: ResolverOptions<TFieldValues>) => void` | — |
| `@hookform/resolvers/typebox` | `typeboxResolver` | `(schema: any) => Resolver<Static<Schema, TypeContext>, Context, StaticDecode<Schema, TypeConte...` | Creates a resolver for react-hook-form using Typebox schema validation |
| `@hookform/resolvers/yup` | `yupResolver` | `(schema: any, schemaOptions?: any, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Yup.InferType<any>, Context, Yup.InferType<any>>` | — |
| `@hookform/resolvers/joi` | `joiResolver` | `(schema: T, schemaOptions?: any, factoryOptions?: { mode?: "async" \| "sync" \| undefined; } \| undefined) => <TFieldValues extends FieldValues, TContext>(values: TFieldValues, context: T...` | Creates a resolver for react-hook-form using Joi schema validation |
| `@hookform/resolvers/vest` | `vestResolver` | `(schema: Suite<any, any, (values: TValues, names?: FieldName<TValues>[] \| undefined, context?: T..., schemaOptions?: undefined, factoryOptions?: { mode?: "async" \| "sync" \| undefined; rawValues?: boolean \| undefined; } \| undefined) => (values: TValues, context: TContext \| undefined, options: ResolverOptions<TVa...` | Creates a resolver for react-hook-form using Vest validation |
| `@hookform/resolvers/superstruct` | `superstructResolver` | `(schema: Struct<Output, any>, schemaOptions: Omit<any, "coerce"> & { coerce: true; }, resolverOptions?: { raw?: boolean \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/class-validator` | `classValidatorResolver` | `(schema: ClassConstructor<Schema>, schemaOptions?: { validator?: any; transformer?: any; } \| undefined, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: boolean \| undefined; } \| undefined) => Resolver<Schema>` | Creates a resolver for react-hook-form using class-validator schema validation |
| `@hookform/resolvers/io-ts` | `ioTsResolver` | `(schema: t.Type<Output, Input>, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/nope` | `nopeResolver` | `(schema: T, schemaOptions?: any, resolverOptions?: { mode?: "async" \| "sync" \| undefined; rawValues?: boolean \| undefined; } \| undefined) => <TFieldValues extends FieldValues, TContext extends Context>(values: TFieldVa...` | Creates a resolver for react-hook-form using Nope schema validation |
| `@hookform/resolvers/computed-types` | `computedTypesResolver` | `(schema: FunctionType<Output, [Input]>) => Resolver<Input, Context, Output>` | Creates a resolver for react-hook-form using computed-types schema validation |
| `@hookform/resolvers/typanion` | `typanionResolver` | `(schema: t.StrictValidator<Input, Input>, schemaOptions?: Pick<t.ValidationState, "coercions" \| "coercion"> \| undefined, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, t.InferType<t.StrictValidator<Input, Input>>>` | — |
| `@hookform/resolvers/ajv` | `ajvResolver` | `(schema: Ajv.JSONSchemaType<T>, schemaOptions?: any, factoryOptions?: { mode?: "async" \| "sync" \| undefined; } \| undefined) => <TFieldValues extends FieldValues, TContext>(values: TFieldValues, context: T...` | Creates a resolver for react-hook-form using Ajv schema validation |
| `@hookform/resolvers/arktype` | `arktypeResolver` | `(schema: StandardSchemaV1<Input, Output>, _schemaOptions?: undefined, resolverOptions?: { raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/valibot` | `valibotResolver` | `(schema: any, schemaOptions?: Partial<Omit<Config<InferIssue<any>>, "abortPipeEarly" \| "skipPipe">> \| undefined, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/typeschema` | `typeschemaResolver` | `(schema: StandardSchemaV1<Input, Output>, _schemaOptions?: undefined, resolverOptions?: { raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/effect-ts` | `effectTsResolver` | `(schema: Schema.Codec<Output, Input, never, unknown>, schemaOptions?: any, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/vine` | `vineResolver` | `(schema: VineValidator<ConstructableSchema<Input, Output, Output>, any>, schemaOptions?: any, resolverOptions?: { mode?: "async" \| "sync" \| undefined; raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |
| `@hookform/resolvers/fluentvalidation-ts` | `fluentValidationResolver` | `(validator: Validator<TFieldValues>) => Resolver<TFieldValues>` | Creates a resolver for react-hook-form using FluentValidation schema validation |
| `@hookform/resolvers/fluentvalidation-ts` | `fluentAsyncValidationResolver` | `(validator: TValidator) => Resolver<TFieldValues>` | — |
| `@hookform/resolvers/standard-schema` | `standardSchemaResolver` | `(schema: StandardSchemaV1<Input, Output>, _schemaOptions?: undefined, resolverOptions?: { raw?: false \| undefined; } \| undefined) => Resolver<Input, Context, Output>` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@hookform/resolvers/joi` | `Resolver` | — |
| `@hookform/resolvers/vest` | `ICreateResult` | — |
| `@hookform/resolvers/vest` | `Resolver` | — |
| `@hookform/resolvers/vest` | `VestErrors` | — |
| `@hookform/resolvers/nope` | `Resolver` | — |
| `@hookform/resolvers/ajv` | `Resolver` | — |
| `@hookform/resolvers/ajv` | `AjvError` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
