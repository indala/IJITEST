# `bcryptjs`

- **Installed Version**: `3.0.3` (`package.json` range: `^3.0.3`)
- **Dependency Type**: `dependency`
- **Description**: Optimized bcrypt in plain JavaScript with zero dependencies, with TypeScript support. Compatible to 'bcrypt'.
- **License**: `BSD-3-Clause`
- **Project Usage**: Imported in **3** file(s)

## Package Entrypoints & Exports

- **Main**: `umd/index.js`
- **Types**: `umd/index.d.ts`
- **CLI Binaries**: `bcrypt` (`bin/bcrypt`)
- **Export Subpaths**: `bcryptjs`

## Usage in This Repository

- **Imported Subpaths**: `bcryptjs`
- **Files**:
  - `src/actions/users.ts`
  - `src/lib/auth.ts`
  - `src/lib/gate-f-e2e-http.integration.test.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/actions/users.ts` | `bcryptjs` | `{ hash }` |
| `src/lib/auth.ts` | `bcryptjs` | `{ compare, hash }` |
| `src/lib/gate-f-e2e-http.integration.test.ts` | `bcryptjs` | `{ hashSync }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `bcryptjs` | `setRandomFallback` | `(random: RandomFallback) => void` | Sets the pseudo random number generator to use as a fallback if neither node's crypto module nor the Web Crypto API is available. Please note: It is highly important that the PRNG  |
| `bcryptjs` | `genSaltSync` | `(rounds?: number \| undefined) => string` | Synchronously generates a salt. |
| `bcryptjs` | `genSalt` | `(rounds?: number \| undefined) => Promise<string>` | Asynchronously generates a salt. |
| `bcryptjs` | `hashSync` | `(password: string, salt?: string \| number \| undefined) => string` | Synchronously generates a hash for the given password. |
| `bcryptjs` | `hash` | `(password: string, salt: string \| number) => Promise<string>` | Asynchronously generates a hash for the given password. |
| `bcryptjs` | `compareSync` | `(password: string, hash: string) => boolean` | Synchronously tests a password against a hash. |
| `bcryptjs` | `compare` | `(password: string, hash: string) => Promise<boolean>` | Asynchronously tests a password against a hash. |
| `bcryptjs` | `getRounds` | `(hash: string) => number` | Gets the number of rounds used to encrypt the specified hash. |
| `bcryptjs` | `getSalt` | `(hash: string) => string` | Gets the salt portion from a hash. Does not validate the hash. |
| `bcryptjs` | `truncates` | `(password: string) => boolean` | Tests if a password will be truncated when hashed, that is its length is greater than 72 bytes when converted to UTF-8. |
| `bcryptjs` | `encodeBase64` | `(b: Readonly<ArrayLike<number>>, len: number) => string` | Encodes a byte array to base64 with up to len bytes of input, using the custom bcrypt alphabet. |
| `bcryptjs` | `decodeBase64` | `(s: string, len: number) => number[]` | Decodes a base64 encoded string to up to len bytes of output, using the custom bcrypt alphabet. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `bcryptjs` | `Callback` | Called with an error on failure or a value of type `T` upon success. |
| `bcryptjs` | `ProgressCallback` | Called with the percentage of rounds completed (0.0 - 1.0), maximally once per `MAX_EXECUTION_TIME = 100` ms. |
| `bcryptjs` | `RandomFallback` | Called to obtain random bytes when both Web Crypto API and Node.js crypto are not available. |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
