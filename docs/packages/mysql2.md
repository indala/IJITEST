# `mysql2`

- **Installed Version**: `3.27.0` (`package.json` range: `^3.27.0`)
- **Dependency Type**: `dependency`
- **Description**: fast mysql driver. Implements core protocol, prepared statements, ssl and compression in native JS
- **License**: `MIT`
- **Homepage**: https://sidorares.github.io/node-mysql2/docs
- **Project Usage**: Imported in **2** file(s)

## Package Entrypoints & Exports

- **Main**: `index.js`
- **Types**: `typings/mysql/index`
- **Export Subpaths**: `mysql2`, `mysql2/package.json`, `mysql2/promise`, `mysql2/promise.js`
- **Peer Dependencies**: `@types/node@>= 8`

## Usage in This Repository

- **Imported Subpaths**: `mysql2/promise`
- **Files**:
  - `src/lib/db.ts`
  - `src/lib/gate-f-test-db.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/db.ts` | `mysql2/promise` | `mysql` |
| `src/lib/gate-f-test-db.ts` | `mysql2/promise` | `mysql` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `mysql2/promise` | `createConnection` | `(connectionUri: string) => Promise<Connection>` | — |
| `mysql2/promise` | `createPool` | `(connectionUri: string) => Pool` | — |
| `mysql2/promise` | `createPoolCluster` | `(config?: PoolClusterOptions \| undefined) => PoolCluster` | — |
| `mysql2/promise` | `createServer` | `(handler: (conn: Connection) => any) => Server` | — |
| `mysql2/promise` | `expand` | `(...args: any) => any` | — |
| `mysql2/promise` | `setMaxParserCache` | `(max: number) => void` | — |
| `mysql2/promise` | `clearParserCache` | `() => void` | — |
| `mysql2` | `createConnection` | `(connectionUri: string) => Connection` | — |
| `mysql2` | `createPool` | `(connectionUri: string) => Pool` | — |
| `mysql2` | `createPoolCluster` | `(config?: PoolClusterOptions \| undefined) => PoolCluster` | — |
| `mysql2` | `createServer` | `(handler: (conn: Connection) => any) => Server` | — |
| `mysql2` | `expand` | `(...args: any) => any` | — |
| `mysql2` | `setMaxParserCache` | `(max: number) => void` | — |
| `mysql2` | `clearParserCache` | `() => void` | — |
| `mysql2/promise.js` | `createConnection` | `(connectionUri: string) => Promise<Connection>` | — |
| `mysql2/promise.js` | `createPool` | `(connectionUri: string) => Pool` | — |
| `mysql2/promise.js` | `createPoolCluster` | `(config?: PoolClusterOptions \| undefined) => PoolCluster` | — |
| `mysql2/promise.js` | `createServer` | `(handler: (conn: Connection) => any) => Server` | — |
| `mysql2/promise.js` | `expand` | `(...args: any) => any` | — |
| `mysql2/promise.js` | `setMaxParserCache` | `(max: number) => void` | — |
| `mysql2/promise.js` | `clearParserCache` | `() => void` | — |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `mysql2/promise` | `Connection` | `() => Connection` | `config`, `threadId`, `state`, `connect`, `ping`, `reset`, `beginTransaction`, `commit`, `rollback`, `changeUser`, `prepare`, `unprepare`, `end`, `destroy`, `pause` | — |
| `mysql2/promise` | `PoolConnection` | `() => PoolConnection` | `release`, `connection` | — |
| `mysql2/promise` | `PrepareStatementInfo` | `() => PrepareStatementInfo` | `close`, `execute` | — |
| `mysql2` | `PrepareStatementInfo` | `() => PrepareStatementInfo` | `close`, `execute` | — |
| `mysql2` | `Connection` | `() => Connection` | `config`, `threadId`, `authorized`, `state`, `beginTransaction`, `connect`, `commit`, `changeUser`, `end`, `destroy`, `pause`, `resume`, `escape`, `escapeId`, `format` | — |
| `mysql2` | `PoolConnection` | `() => PoolConnection` | `connection`, `release`, `promise` | — |
| `mysql2/promise.js` | `Connection` | `() => Connection` | `config`, `threadId`, `state`, `connect`, `ping`, `reset`, `beginTransaction`, `commit`, `rollback`, `changeUser`, `prepare`, `unprepare`, `end`, `destroy`, `pause` | — |
| `mysql2/promise.js` | `PoolConnection` | `() => PoolConnection` | `release`, `connection` | — |
| `mysql2/promise.js` | `PrepareStatementInfo` | `() => PrepareStatementInfo` | `close`, `execute` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `mysql2/promise` | `escape` | `any` | — |
| `mysql2/promise` | `escapeId` | `any` | — |
| `mysql2/promise` | `format` | `any` | — |
| `mysql2/promise` | `raw` | `any` | — |
| `mysql2/promise` | `authPlugins` | `{ caching_sha2_password: AuthPluginDefinition<{ overrideIsSecure?: boolean; serverPublicKey?: Rsa...` | — |
| `mysql2/promise` | `CharsetToEncoding` | `string[]` | Constant `CharsetToEncoding`. Please note that `CharsetToEncoding` can only be accessed from the `mysql` object and not imported directly. |
| `mysql2/promise` | `TypedParameter` | `TypedParameter` | Constant `TypedParameter`. Please note that `TypedParameter` can only be accessed from the `mysql` object and not imported directly. |
| `mysql2` | `escape` | `any` | — |
| `mysql2` | `escapeId` | `any` | — |
| `mysql2` | `format` | `any` | — |
| `mysql2` | `raw` | `any` | — |
| `mysql2` | `authPlugins` | `{ caching_sha2_password: AuthPluginDefinition<{ overrideIsSecure?: boolean; serverPublicKey?: Rsa...` | — |
| `mysql2` | `CharsetToEncoding` | `string[]` | Constant `CharsetToEncoding`. Please note that `CharsetToEncoding` can only be accessed from the `mysql` object and not imported directly. |
| `mysql2` | `TypedParameter` | `TypedParameter` | Constant `TypedParameter`. Please note that `TypedParameter` can only be accessed from the `mysql` object and not imported directly. |
| `mysql2/promise.js` | `escape` | `any` | — |
| `mysql2/promise.js` | `escapeId` | `any` | — |
| `mysql2/promise.js` | `format` | `any` | — |
| `mysql2/promise.js` | `raw` | `any` | — |
| `mysql2/promise.js` | `authPlugins` | `{ caching_sha2_password: AuthPluginDefinition<{ overrideIsSecure?: boolean; serverPublicKey?: Rsa...` | — |
| `mysql2/promise.js` | `CharsetToEncoding` | `string[]` | Constant `CharsetToEncoding`. Please note that `CharsetToEncoding` can only be accessed from the `mysql` object and not imported directly. |
| `mysql2/promise.js` | `TypedParameter` | `TypedParameter` | Constant `TypedParameter`. Please note that `TypedParameter` can only be accessed from the `mysql` object and not imported directly. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `mysql2/promise` | `PreparedStatementInfo` | — |
| `mysql2/promise` | `Pool` | — |
| `mysql2/promise` | `PoolNamespace` | — |
| `mysql2/promise` | `PoolCluster` | — |
| `mysql2/promise` | `ConnectionOptions` | — |
| `mysql2/promise` | `SslOptions` | — |
| `mysql2/promise` | `PoolOptions` | — |
| `mysql2/promise` | `PoolClusterOptions` | — |
| `mysql2/promise` | `QueryOptions` | — |
| `mysql2/promise` | `QueryError` | — |
| `mysql2/promise` | `ExecuteValues` | — |
| `mysql2/promise` | `QueryValues` | — |
| `mysql2/promise` | `Query` | — |
| `mysql2/promise` | `Prepare` | — |
| `mysql2/promise` | `ConnectionConfig` | — |
| `mysql2/promise` | `QueryTraceContext` | — |
| `mysql2/promise` | `ExecuteTraceContext` | — |
| `mysql2/promise` | `ConnectTraceContext` | — |
| `mysql2/promise` | `PoolConnectTraceContext` | — |
| `mysql2/promise` | `QueryResult` | — |
| `mysql2/promise` | `OkPacket` | — |
| `mysql2/promise` | `RowDataPacket` | — |
| `mysql2/promise` | `FieldPacket` | — |
| `mysql2/promise` | `Field` | — |
| `mysql2/promise` | `ProcedureCallPacket` | — |
| `mysql2/promise` | `ResultSetHeader` | — |
| `mysql2/promise` | `OkPacketParams` | — |
| `mysql2/promise` | `ErrorPacketParams` | — |
| `mysql2/promise` | `AuthPlugin` | — |
| `mysql2/promise` | `AuthPluginDefinition` | — |
| `mysql2/promise` | `Types` | `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11` |
| `mysql2/promise` | `Charsets` | `BIG5_CHINESE_CI`, `LATIN2_CZECH_CS`, `DEC8_SWEDISH_CI`, `CP850_GENERAL_CI`, `LATIN1_GERMAN1_CI`, `HP8_ENGLISH_CI`, `KOI8R_GENERAL_CI`, `LATIN1_SWEDISH_CI`, `LATIN2_GENERAL_CI`, `SWE7_SWEDISH_CI`, `ASCII_GENERAL_CI`, `UJIS_JAPANESE_CI` |
| `mysql2/promise` | `TypeCast` | — |
| `mysql2/promise` | `TypeCastField` | — |
| `mysql2/promise` | `TypeCastGeometry` | — |
| `mysql2/promise` | `TypeCastNext` | — |
| `mysql2/promise` | `TypeCastType` | — |
| `mysql2/promise` | `TypedParameterValue` | A bind parameter carrying an explicit MySQL type. Produced by the `TypedParameter` factories and accepted anywhere `execute()` takes a value. The declared type is sent verbatim in  |
| `mysql2/promise` | `TypedParameterInput` | — |
| `mysql2/promise` | `TypedParameterFactory` | — |
| `mysql2/promise` | `IntegerTypedParameterFactory` | — |
| `mysql2/promise` | `JsonTypedParameterFactory` | — |
| `mysql2/promise` | `ConnectionState` | — |
| `mysql2` | `ConnectionOptions` | — |
| `mysql2` | `SslOptions` | — |

_Showing first 45 of 128 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`OkPacket`** (`mysql2/promise`): `OkPacket` is deprecated and might be removed in the future major release. Please use `ResultSetHeader` instead.
- **`Field`** (`mysql2/promise`): `Field` is deprecated and might be removed in the future major release. Please use `TypeCastField` type instead.
- **`OkPacket`** (`mysql2`): `OkPacket` is deprecated and might be removed in the future major release. Please use `ResultSetHeader` instead.
- **`Field`** (`mysql2`): `Field` is deprecated and might be removed in the future major release. Please use `TypeCastField` type instead.
- **`OkPacket`** (`mysql2/promise.js`): `OkPacket` is deprecated and might be removed in the future major release. Please use `ResultSetHeader` instead.
- **`Field`** (`mysql2/promise.js`): `Field` is deprecated and might be removed in the future major release. Please use `TypeCastField` type instead.
