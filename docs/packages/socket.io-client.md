# `socket.io-client`

- **Installed Version**: `4.8.4` (`package.json` range: `^4.8.4`)
- **Dependency Type**: `dependency`
- **Description**: Realtime application framework client
- **License**: `MIT`
- **Homepage**: https://github.com/socketio/socket.io/tree/main/packages/socket.io-client#readme
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `./build/cjs/index.js`
- **Module (ESM)**: `./build/esm/index.js`
- **Types**: `./build/esm/index.d.ts`
- **Export Subpaths**: `socket.io-client/package.json`, `socket.io-client/dist/socket.io.js`, `socket.io-client/dist/socket.io.js.map`, `socket.io-client`, `socket.io-client/debug`

## Usage in This Repository

- **Imported Subpaths**: `socket.io-client`
- **Files**:
  - `src/components/providers/SocketProvider.tsx`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/components/providers/SocketProvider.tsx` | `socket.io-client` | `{ io, Socket }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `socket.io-client` | `io` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |
| `socket.io-client` | `connect` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |
| `socket.io-client` | `default` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |
| `socket.io-client/debug` | `io` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |
| `socket.io-client/debug` | `connect` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |
| `socket.io-client/debug` | `default` | `(opts?: Partial<ManagerOptions & SocketOptions> \| undefined) => Socket<DefaultEventsMap, DefaultEventsMap>` | Looks up an existing `Manager` for multiplexing. If the user summons: `io('http://localhost/a');` `io('http://localhost/b');` We reuse the existing instance based on same scheme/po |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `socket.io-client` | `Manager` | `(opts: Partial<ManagerOptions>) => Manager<ListenEvents, EmitEvents>` | `ListenEvents`, `EmitEvents`, `engine`, `uri`, `opts`, `nsps`, `subs`, `backoff`, `setTimeoutFn`, `clearTimeoutFn`, `encoder`, `decoder`, `skipReconnect`, `reconnection`, `reconnectionAttempts` | — |
| `socket.io-client` | `Socket` | `(io: Manager<DefaultEventsMap, DefaultEventsMap>, nsp: string, opts?: Partial<SocketOptions> \| undefined) => Socket<ListenEvents, EmitEvents>` | `ListenEvents`, `EmitEvents`, `io`, `id`, `connected`, `recovered`, `auth`, `receiveBuffer`, `sendBuffer`, `nsp`, `ids`, `acks`, `flags`, `subs`, `disconnected` | A Socket is the fundamental class for interacting with the server. A Socket belongs to a certain Namespace (by default /) and uses an underlying {@link Manager} to communicate. |
| `socket.io-client/debug` | `Manager` | `(opts: Partial<ManagerOptions>) => Manager<ListenEvents, EmitEvents>` | `ListenEvents`, `EmitEvents`, `engine`, `uri`, `opts`, `nsps`, `subs`, `backoff`, `setTimeoutFn`, `clearTimeoutFn`, `encoder`, `decoder`, `skipReconnect`, `reconnection`, `reconnectionAttempts` | — |
| `socket.io-client/debug` | `Socket` | `(io: Manager<DefaultEventsMap, DefaultEventsMap>, nsp: string, opts?: Partial<SocketOptions> \| undefined) => Socket<ListenEvents, EmitEvents>` | `ListenEvents`, `EmitEvents`, `io`, `id`, `connected`, `recovered`, `auth`, `receiveBuffer`, `sendBuffer`, `nsp`, `ids`, `acks`, `flags`, `subs`, `disconnected` | A Socket is the fundamental class for interacting with the server. A Socket belongs to a certain Namespace (by default /) and uses an underlying {@link Manager} to communicate. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `socket.io-client` | `DisconnectDescription` | — |
| `socket.io-client` | `ExtendedError` | — |
| `socket.io-client` | `ManagerOptions` | — |
| `socket.io-client` | `ManagerReservedEvents` | — |
| `socket.io-client` | `SocketOptions` | — |
| `socket.io-client` | `SocketReservedEvents` | — |
| `socket.io-client/debug` | `DisconnectDescription` | — |
| `socket.io-client/debug` | `ExtendedError` | — |
| `socket.io-client/debug` | `ManagerOptions` | — |
| `socket.io-client/debug` | `ManagerReservedEvents` | — |
| `socket.io-client/debug` | `SocketOptions` | — |
| `socket.io-client/debug` | `SocketReservedEvents` | — |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
