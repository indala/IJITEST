# `tailwind-merge`

- **Installed Version**: `3.7.3` (`package.json` range: `^3.7.3`)
- **Dependency Type**: `dependency`
- **Description**: Merge Tailwind CSS classes without style conflicts
- **License**: `MIT`
- **Homepage**: https://github.com/dcastil/tailwind-merge
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/bundle-cjs.js`
- **Types**: `./dist/types.d.ts`
- **Export Subpaths**: `tailwind-merge`, `tailwind-merge/es5`, `tailwind-merge/unstable-do-not-import`

## Usage in This Repository

- **Imported Subpaths**: `tailwind-merge`
- **Files**:
  - `src/lib/utils.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/utils.ts` | `tailwind-merge` | `{ extendTailwindMerge }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `tailwind-merge` | `createTailwindMerge` | `(createConfigFirst: CreateConfigFirst, ...createConfigRest: CreateConfigSubsequent$1[]) => TailwindMerge` | — |
| `tailwind-merge` | `extendTailwindMerge` | `(configExtension: ConfigExtension<AdditionalClassGroupIds \| DefaultClassGroupIds, AdditionalThemeGroupIds..., ...createConfig: CreateConfigSubsequent[]) => (...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge` | `fromTheme` | `(key: NoInfer<AdditionalThemeGroupIds \| DefaultThemeGroupIdsInner>) => ThemeGetter` | — |
| `tailwind-merge` | `getDefaultConfig` | `() => { readonly cacheSize: 500; readonly theme: { readonly animate: readonly ["spi...` | — |
| `tailwind-merge` | `mergeConfigs` | `(baseConfig: AnyConfig, __1: ConfigExtension<ClassGroupIds, ThemeGroupIds>) => AnyConfig` | — |
| `tailwind-merge` | `twJoin` | `(...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge` | `twMerge` | `(...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge/es5` | `createTailwindMerge` | `(createConfigFirst: CreateConfigFirst, ...createConfigRest: CreateConfigSubsequent$1[]) => TailwindMerge` | — |
| `tailwind-merge/es5` | `extendTailwindMerge` | `(configExtension: ConfigExtension<AdditionalClassGroupIds \| DefaultClassGroupIds, AdditionalThemeGroupIds..., ...createConfig: CreateConfigSubsequent[]) => (...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge/es5` | `fromTheme` | `(key: NoInfer<AdditionalThemeGroupIds \| DefaultThemeGroupIdsInner>) => ThemeGetter` | — |
| `tailwind-merge/es5` | `getDefaultConfig` | `() => { readonly cacheSize: 500; readonly theme: { readonly animate: readonly ["spi...` | — |
| `tailwind-merge/es5` | `mergeConfigs` | `(baseConfig: AnyConfig, __1: ConfigExtension<ClassGroupIds, ThemeGroupIds>) => AnyConfig` | — |
| `tailwind-merge/es5` | `twJoin` | `(...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge/es5` | `twMerge` | `(...classLists: ClassNameValue[]) => string` | — |
| `tailwind-merge/unstable-do-not-import` | `createClassGroupLookup` | `(config: AnyConfig) => (className: string) => { className: string; classGroupId: string; }[]` | Observes every successful class-map lookup needed to merge a single candidate. Build-time pruning needs intermediate base matches as well as a final slash match, or removing a base |
| `tailwind-merge/unstable-do-not-import` | `createClassGroupUtils` | `(config: AnyConfig) => { getClassGroupId: (className: string) => string \| undefined; getConflictingC...` | — |
| `tailwind-merge/unstable-do-not-import` | `createParseClassName` | `(config: AnyConfig) => (className: string) => ParsedClassName` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `tailwind-merge` | `ClassNameValue` | The code in this file is copied from https://github.com/lukeed/clsx and modified to suit the needs of tailwind-merge better. Specifically: - Runtime code from https://github.com/lu |
| `tailwind-merge` | `ClassValidator` | — |
| `tailwind-merge` | `Config` | Type the tailwind-merge configuration adheres to. |
| `tailwind-merge` | `ConfigExtension` | Type of the configuration object that can be passed to `extendTailwindMerge`. |
| `tailwind-merge` | `DefaultClassGroupIds` | Class group IDs included in the default configuration of tailwind-merge. |
| `tailwind-merge` | `DefaultThemeGroupIds` | Theme group IDs included in the default configuration of tailwind-merge. If you want to use a scale that is not supported in the `ThemeObject` type, consider using `classGroups` in |
| `tailwind-merge` | `ExperimentalParseClassNameParam` | Type of param passed to the `experimentalParseClassName` function. This is an experimental feature and may introduce breaking changes in any minor version update. |
| `tailwind-merge` | `ExperimentalParsedClassName` | Type of the result returned by the `experimentalParseClassName` function. This is an experimental feature and may introduce breaking changes in any minor version update. |
| `tailwind-merge/es5` | `ClassNameValue` | The code in this file is copied from https://github.com/lukeed/clsx and modified to suit the needs of tailwind-merge better. Specifically: - Runtime code from https://github.com/lu |
| `tailwind-merge/es5` | `ClassValidator` | — |
| `tailwind-merge/es5` | `Config` | Type the tailwind-merge configuration adheres to. |
| `tailwind-merge/es5` | `ConfigExtension` | Type of the configuration object that can be passed to `extendTailwindMerge`. |
| `tailwind-merge/es5` | `DefaultClassGroupIds` | Class group IDs included in the default configuration of tailwind-merge. |
| `tailwind-merge/es5` | `DefaultThemeGroupIds` | Theme group IDs included in the default configuration of tailwind-merge. If you want to use a scale that is not supported in the `ThemeObject` type, consider using `classGroups` in |
| `tailwind-merge/es5` | `ExperimentalParseClassNameParam` | Type of param passed to the `experimentalParseClassName` function. This is an experimental feature and may introduce breaking changes in any minor version update. |
| `tailwind-merge/es5` | `ExperimentalParsedClassName` | Type of the result returned by the `experimentalParseClassName` function. This is an experimental feature and may introduce breaking changes in any minor version update. |
| `tailwind-merge/unstable-do-not-import` | `AnyConfig` | type of the tailwind-merge configuration that allows for any possible configuration. |
| `tailwind-merge/unstable-do-not-import` | `ClassGroup` | — |
| `tailwind-merge/unstable-do-not-import` | `ThemeGetter` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
