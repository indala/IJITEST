# `@types/nodemailer`

- **Installed Version**: `8.0.2` (`package.json` range: `^8.0.2`)
- **Dependency Type**: `devDependency`
- **Description**: TypeScript definitions for nodemailer
- **License**: `MIT`
- **Homepage**: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/nodemailer
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Types**: `index.d.ts`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@types/nodemailer` | `createTransport` | `(transport: SMTPPool \| Options, defaults?: Options \| undefined) => Transporter<SentMessageInfo, Options>` | — |
| `@types/nodemailer` | `createTestAccount` | `(apiUrl: string, callback: (err: Error \| null, testAccount: TestAccount) => void) => void` | — |
| `@types/nodemailer` | `getTestMessageUrl` | `(info: @types/nodemailer/lib/ses-transport/index.SentMessageInfo \| @types/nodemailer/lib/smtp-...) => string \| false` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@types/nodemailer` | `SendMailOptions` | — |
| `@types/nodemailer` | `Transporter` | — |
| `@types/nodemailer` | `SentMessageInfo` | — |
| `@types/nodemailer` | `Transport` | — |
| `@types/nodemailer` | `TransportOptions` | — |
| `@types/nodemailer` | `TestAccount` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
