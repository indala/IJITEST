# `react-hook-form`

- **Installed Version**: `7.94.0` (`package.json` range: `^7.94.0`)
- **Dependency Type**: `dependency`
- **Description**: Performant, flexible and extensible forms library for React Hooks
- **License**: `MIT`
- **Homepage**: https://react-hook-form.com
- **Project Usage**: Imported in **8** file(s)

## Package Entrypoints & Exports

- **Main**: `dist/index.cjs.js`
- **Module (ESM)**: `dist/index.esm.mjs`
- **Types**: `dist/index.d.ts`
- **Export Subpaths**: `react-hook-form/package.json`, `react-hook-form`, `react-hook-form/devtools`
- **Peer Dependencies**: `@types/react@*`, `react@^16.8.0 || ^17 || ^18 || ^19`

## Usage in This Repository

- **Imported Subpaths**: `react-hook-form`
- **Files**:
  - `src/components/ui/form.tsx`
  - `src/features/contact/components/ContactForm.tsx`
  - `src/features/submissions/components/SubmissionForm.tsx`
  - `src/features/submissions/components/form/AuthorDetailsFields.tsx`
  - `src/features/submissions/components/form/CoAuthorsSection.tsx`
  - `src/features/submissions/components/form/DeclarationsSection.tsx`
  - `src/features/submissions/components/form/ManuscriptUploadDropzone.tsx`
  - `src/features/submissions/components/form/ReviewerSuggestionsSection.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/components/ui/form.tsx` | `react-hook-form` | `{ Controller, FormProvider, useFormContext, useFormState, type ControllerProps, type Field` |
| `src/features/contact/components/ContactForm.tsx` | `react-hook-form` | `{ useForm }` |
| `src/features/submissions/components/form/AuthorDetailsFields.tsx` | `react-hook-form` | `{ UseFormReturn }` |
| `src/features/submissions/components/form/CoAuthorsSection.tsx` | `react-hook-form` | `{ useFieldArray, type Control }` |
| `src/features/submissions/components/form/DeclarationsSection.tsx` | `react-hook-form` | `{ Control, UseFormSetValue }` |
| `src/features/submissions/components/form/ManuscriptUploadDropzone.tsx` | `react-hook-form` | `{ type Control }` |
| `src/features/submissions/components/form/ReviewerSuggestionsSection.tsx` | `react-hook-form` | `{ useFieldArray, type Control }` |
| `src/features/submissions/components/SubmissionForm.tsx` | `react-hook-form` | `{ useForm }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `react-hook-form` | `FieldArray` | `(props: FieldArrayProps<TFieldValues, TName, TKeyName>) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | Component based on `useFieldArray` hook to work with controlled component. |
| `react-hook-form` | `FormState` | `(__0: FormStateProps<TFieldValues, TTransformedValues>) => ReactNode` | — |
| `react-hook-form` | `FormStateSubscribe` | `(__0: FormStateProps<TFieldValues, TTransformedValues>) => ReactNode` | **DEPRECATED**: Use `FormState` instead. Kept as an alias for backward compatibility. |
| `react-hook-form` | `Controller` | `(props: ControllerProps<TFieldValues, TName, TTransformedValues>) => ReactElement<unknown, string \| JSXElementConstructor<any>>` | Component wrapper around `useController` for controlled inputs. |
| `react-hook-form` | `ErrorMessage` | `(__0: ErrorMessageProps<TFieldValues>) => ReactElement<any, string \| JSXElementConstructor<any>> \| null` | Displays the validation error for a single field. Reads from `control` when provided, otherwise from the nearest `FormProvider`. |
| `react-hook-form` | `Form` | `(props: FormProps<TFieldValues, TTransformedValues>) => ReactNode` | Form component that handles submission, including optional `action` fetch and server error wiring. |
| `react-hook-form` | `appendErrors` | `(name: string, validateAllFieldCriteria: boolean, errors: Partial<Record<string, FieldError>>, type: string, message: ValidateResult) => {}` | — |
| `react-hook-form` | `createFormControl` | `(props?: Partial<{ mode: "onSubmit" \| "onBlur" \| "onChange" \| "onTouched" \| "all"; disabled: boo...) => Omit<UseFormReturn<TFieldValues, TContext, TTransformedValues>, "formState"> ...` | — |
| `react-hook-form` | `useController` | `(props: UseControllerProps<TFieldValues, TName, TTransformedValues>) => UseControllerReturn<TFieldValues, TName>` | Hook for controlled inputs. Returns `field`, `fieldState`, and `formState`. Re-renders are isolated to the hook level. |
| `react-hook-form` | `useFieldArray` | `(props: UseFieldArrayProps<TFieldValues, TFieldArrayName, TKeyName, TTransformedValues>) => UseFieldArrayReturn<TFieldValues, TFieldArrayName, TKeyName>` | Hook for dynamic field arrays. Provides `fields` and mutation methods: `append`, `prepend`, `remove`, `insert`, `swap`, `move`, `update`, `replace`. |
| `react-hook-form` | `useForm` | `(props?: Partial<{ mode: "onSubmit" \| "onBlur" \| "onChange" \| "onTouched" \| "all"; disabled: boo...) => UseFormReturn<TFieldValues, TContext, TTransformedValues>` | Core hook for managing a form. Returns all methods and state for registration, validation, and submission. |
| `react-hook-form` | `useFormContext` | `() => UseFormReturn<TFieldValues, TContext, TTransformedValues>` | Retrieves all `useForm` methods from the nearest `FormProvider`. Use in deeply nested components to avoid prop-drilling. |
| `react-hook-form` | `FormProvider` | `(__0: FormProviderProps<TFieldValues, TContext, TTransformedValues>) => Element` | Provides all `useForm` methods to the component tree via React Context. Pair with `useFormContext` to consume them in any descendant. |
| `react-hook-form` | `useFormState` | `(props?: Partial<{ control?: Control<TFieldValues, any, TTransformedValues> \| undefined; disable...) => UseFormStateReturn<TFieldValues>` | Subscribes to form state with re-renders isolated to this hook. Optionally scope to specific field names to minimize re-render surface. |
| `react-hook-form` | `useWatch` | `(props: { name?: undefined; defaultValue?: DeepPartialSkipArrayKey<TFieldValues> \| undefined; c...) => DeepPartialSkipArrayKey<TFieldValues>` | Watches the entire form; re-renders when any value changes. Watches a single field by name. Watches the entire form and derives a value via `compute`. Watches a single field and de |
| `react-hook-form` | `get` | `(object: T, path?: string \| null \| undefined, defaultValue?: unknown) => TResult` | — |
| `react-hook-form` | `set` | `(object: FieldValues, path: string, value?: unknown) => void` | — |
| `react-hook-form` | `Watch` | `(props: WatchProps<TFieldName, TFieldValues, TContext, TTransformedValues, TComputeValue>) => ReactNode \| ReactNode[]` | Component wrapper around `useWatch`. Re-renders only when watched fields change. |
| `react-hook-form/devtools` | `DevTool` | `(__0?: DevToolProps<T> \| undefined) => Element` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `react-hook-form` | `FormStateProps` | — |
| `react-hook-form` | `FormStateSubscribeProps` | — |
| `react-hook-form` | `ErrorMessageProps` | — |
| `react-hook-form` | `ControllerFieldState` | — |
| `react-hook-form` | `ControllerRenderProps` | — |
| `react-hook-form` | `UseControllerProps` | — |
| `react-hook-form` | `UseControllerReturn` | — |
| `react-hook-form` | `ControllerProps` | Render function to provide the control for the field. |
| `react-hook-form` | `Message` | — |
| `react-hook-form` | `MultipleFieldErrors` | — |
| `react-hook-form` | `FieldError` | — |
| `react-hook-form` | `ErrorOption` | — |
| `react-hook-form` | `DeepRequired` | — |
| `react-hook-form` | `FieldErrorsImpl` | — |
| `react-hook-form` | `GlobalError` | — |
| `react-hook-form` | `FieldErrors` | — |
| `react-hook-form` | `FieldPathError` | Resolves the error type stored by {@link FieldErrors} for a field path. |
| `react-hook-form` | `InternalFieldErrors` | — |
| `react-hook-form` | `EventType` | — |
| `react-hook-form` | `UseFieldArrayProps` | — |
| `react-hook-form` | `FieldArrayWithId` | `useFieldArray` returned `fields` with unique id |
| `react-hook-form` | `FieldArrayMethodProps` | `useFieldArray` focus option, ability to toggle focus on and off with `shouldFocus` and setting focus by either field index or name. |
| `react-hook-form` | `UseFieldArraySwap` | Swap field array by supplying from and to index |
| `react-hook-form` | `UseFieldArrayMove` | Move field array by supplying from and to index |
| `react-hook-form` | `UseFieldArrayPrepend` | Prepend field/fields to the start of the fields and optionally focus. The input value will be registered during this action. |
| `react-hook-form` | `UseFieldArrayAppend` | Append field/fields to the end of your fields and focus. The input value will be registered during this action. |
| `react-hook-form` | `UseFieldArrayRemove` | Remove field/fields at particular position. |
| `react-hook-form` | `UseFieldArrayInsert` | Insert field/fields at particular position and focus. |
| `react-hook-form` | `UseFieldArrayUpdate` | Update field/fields at particular position. |
| `react-hook-form` | `UseFieldArrayReplace` | Replace the entire field array values. |
| `react-hook-form` | `UseFieldArrayReturn` | — |
| `react-hook-form` | `FieldArrayProps` | — |
| `react-hook-form` | `InternalFieldName` | — |
| `react-hook-form` | `FieldName` | — |
| `react-hook-form` | `CustomElement` | — |
| `react-hook-form` | `FieldValue` | — |
| `react-hook-form` | `FieldValues` | — |
| `react-hook-form` | `NativeFieldValue` | — |
| `react-hook-form` | `FieldElement` | — |
| `react-hook-form` | `Ref` | — |
| `react-hook-form` | `Field` | — |
| `react-hook-form` | `FieldRefs` | — |
| `react-hook-form` | `NestedValue` | — |
| `react-hook-form` | `DefaultValues` | — |
| `react-hook-form` | `InternalNameSet` | — |

_Showing first 45 of 153 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`FormStateSubscribeProps`** (`react-hook-form`): Use `FormStateProps` instead. Kept as an alias for backward compatibility.
- **`FormStateSubscribe`** (`react-hook-form`): Use `FormState` instead. Kept as an alias for backward compatibility.
- **`NestedValue`** (`react-hook-form`): to be removed in the next major version
