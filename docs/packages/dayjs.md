# `dayjs`

- **Installed Version**: `1.11.23` (`package.json` range: `^1.11.23`)
- **Dependency Type**: `dependency`
- **Description**: 2KB immutable date time library alternative to Moment.js with the same modern API 
- **License**: `MIT`
- **Homepage**: https://day.js.org
- **Project Usage**: Imported in **2** file(s)

## Package Entrypoints & Exports

- **Main**: `dayjs.min.js`
- **Types**: `index.d.ts`

## Usage in This Repository

- **Imported Subpaths**: `dayjs`, `dayjs/plugin/relativeTime`
- **Files**:
  - `src/features/applications/components/ApplicationItemCard.tsx`
  - `src/lib/dayjs.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/features/applications/components/ApplicationItemCard.tsx` | `dayjs` | `dayjs` |
| `src/lib/dayjs.ts` | `dayjs` | `dayjs` |
| `src/lib/dayjs.ts` | `dayjs/plugin/relativeTime` | `relativeTime` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `dayjs` | `extend` | `(plugin: PluginFunc<T>, option?: T \| undefined) => Dayjs` | — |
| `dayjs` | `locale` | `(preset?: string \| ILocale \| undefined, object?: Partial<ILocale> \| undefined, isLocal?: boolean \| undefined) => string` | — |
| `dayjs` | `isDayjs` | `(d: any) => boolean` | — |
| `dayjs` | `unix` | `(t: number) => Dayjs` | — |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `dayjs` | `Dayjs` | `(config?: string \| number \| Dayjs \| Date \| null \| undefined) => Dayjs` | `clone`, `isValid`, `year`, `month`, `date`, `day`, `hour`, `minute`, `second`, `millisecond`, `set`, `get`, `add`, `subtract`, `startOf` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `dayjs` | `Ls` | `{ [key: string]: ILocale; }` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `dayjs` | `ConfigTypeMap` | — |
| `dayjs` | `ConfigType` | — |
| `dayjs` | `FormatObject` | — |
| `dayjs` | `OptionType` | — |
| `dayjs` | `UnitTypeShort` | — |
| `dayjs` | `UnitTypeLong` | — |
| `dayjs` | `UnitTypeLongPlural` | — |
| `dayjs` | `UnitType` | — |
| `dayjs` | `OpUnitType` | — |
| `dayjs` | `QUnitType` | — |
| `dayjs` | `ManipulateType` | — |
| `dayjs` | `PluginFunc` | — |

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`(declaration)`** (`esm/plugin/duration/index.d.ts`): * @deprecated Please use more strict types */ type DurationInputType = string \| number \| object
- **`(declaration)`** (`esm/plugin/duration/index.d.ts`): * @deprecated Please use more strict types */ type DurationAddType = number \| object \| Duration
