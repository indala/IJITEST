# `sanitize-html`

- **Installed Version**: `2.19.0` (`package.json` range: `^2.19.0`)
- **Dependency Type**: `dependency`
- **Description**: Clean up user-submitted HTML, preserving allowlisted elements and allowlisted attributes on a per-element basis
- **License**: `MIT`
- **Homepage**: https://github.com/apostrophecms/apostrophe/tree/main/packages/sanitize-html#readme
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `index.js`

## Usage in This Repository

- **Imported Subpaths**: `sanitize-html`
- **Files**:
  - `src/lib/html-sanitizer.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/html-sanitizer.ts` | `sanitize-html` | `sanitizeHtml` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `sanitize-html` | `simpleTransform` | `(tagName: string, attribs: Attributes, merge?: boolean \| undefined) => Transformer` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `sanitize-html` | `defaults` | `IDefaults` | — |
| `sanitize-html` | `options` | `IOptions` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `sanitize-html` | `Attributes` | — |
| `sanitize-html` | `Tag` | — |
| `sanitize-html` | `Transformer` | — |
| `sanitize-html` | `AllowedAttribute` | — |
| `sanitize-html` | `DisallowedTagsModes` | — |
| `sanitize-html` | `IDefaults` | — |
| `sanitize-html` | `IFrame` | — |
| `sanitize-html` | `IOptions` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
