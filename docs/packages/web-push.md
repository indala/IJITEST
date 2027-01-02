# `web-push`

- **Installed Version**: `4.0.0` (`package.json` range: `^4.0.0`)
- **Dependency Type**: `dependency`
- **Description**: Web Push library for Node.js
- **License**: `MPL-2.0`
- **Homepage**: https://github.com/web-push-libs/web-push#readme
- **Project Usage**: Imported in **1** file(s)

## Package Entrypoints & Exports

- **Main**: `src/index.js`
- **CLI Binaries**: `web-push` (`src/cli.js`)

## Usage in This Repository

- **Imported Subpaths**: `web-push`
- **Files**:
  - `src/lib/notification-service.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/notification-service.ts` | `web-push` | `* as webpush` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `web-push` | `sendNotification` | `(subscription: PushSubscription, payload?: string \| Buffer<ArrayBufferLike> \| null \| undefined, options?: RequestOptions \| undefined) => Promise<SendResult>` | To send a push notification call this method with a subscription, optional payload and any options. Note: you don't need to define a payload, and this method will work without a GC |
| `web-push` | `generateVAPIDKeys` | `() => VapidKeys` | Generate VAPID keys. |
| `web-push` | `setGCMAPIKey` | `(apiKey: string \| null) => void` | This method expects the GCM API key that is linked to the gcm_sender_id in your web app manifest. You can use a GCM API Key from the Google Developer Console or the Cloud Messaging |
| `web-push` | `encrypt` | `(userPublicKey: string, userAuth: string, payload: string \| Buffer<ArrayBufferLike>, contentEncoding: ContentEncoding) => EncryptionResult` | Encrypts the payload according to the Message Encryption for Web Push standard. (sendNotification will automatically encrypt the payload for you, so if you use sendNotification() y |
| `web-push` | `getVapidHeaders` | `(audience: string, subject: string, publicKey: string, privateKey: string, contentEncoding: "aes128gcm", expiration?: number \| undefined) => { Authorization: string; }` | This method takes the required VAPID parameters and returns the required header to be added to a Web Push Protocol Request. |
| `web-push` | `generateRequestDetails` | `(subscription: PushSubscription, payload?: null \| undefined, options?: RequestOptions \| undefined) => RequestDetails & { body: null; }` | Note: When calling generateRequestDetails() the payload argument does not need to be defined, passing in null will return no body and exclude any unnecessary headers. Headers relat |
| `web-push` | `setVapidDetails` | `(subject: string, publicKey: string, privateKey: string) => void` | When making requests where you want to define VAPID details, call this method before sendNotification() or pass in the details and options to sendNotification. |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `web-push` | `WebPushError` | `(message: string, statusCode: number, headers: Headers, body: string, endpoint: string) => WebPushError` | `message`, `statusCode`, `headers`, `body`, `endpoint` | Error thrown when sendNotification() receives a non-200 status code from the push endpoint. |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `web-push` | `supportedContentEncodings` | `{ readonly AES_GCM: "aesgcm" & ContentEncoding; readonly AES_128_GCM: "aws128gcm" & ContentEncodi...` | Map of valid content encodings. |
| `web-push` | `supportedUrgency` | `{ readonly VERY_LOW: "very-low" & Urgency; readonly LOW: "low" & Urgency; readonly NORMAL: "norma...` | Map of valid urgency values. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `web-push` | `ContentEncoding` | Valid content encodings used by encrypt(), getVapidHeaders(), generateRequestDetails() and sendNotification(). |
| `web-push` | `Urgency` | Valid urgency used by RequestOptions. |
| `web-push` | `EncryptionResult` | Returned by encrypt() on success. |
| `web-push` | `VapidKeys` | A private/public key pair for use with VAPID methods. |
| `web-push` | `PushSubscription` | Configuration for a Push Subscription. This can be obtained on the frontend by calling serviceWorkerRegistration.pushManager.subscribe(). The expected format is the same output as  |
| `web-push` | `Headers` | — |
| `web-push` | `HttpsProxyAgentOptions` | Options which can be passed to the https-proxy-agent constructor. These are the usual http.Agent constructor options, and some additional properties: headers - Object containing ad |
| `web-push` | `RequestOptions` | Options for configuring the outgoing request in generateRequestDetails() or sendNotification(). |
| `web-push` | `RequestDetails` | An object containing all the details needed to make a network request. Buffer is null unless a payload was passed into generateRequestDetails(). |
| `web-push` | `SendResult` | If calling sendNotification() was successful, this result contains the response from the push endpoint. |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
