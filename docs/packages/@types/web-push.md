# `@types/web-push`

- **Installed Version**: `3.6.4` (`package.json` range: `^3.6.4`)
- **Dependency Type**: `devDependency`
- **Description**: TypeScript definitions for web-push
- **License**: `MIT`
- **Homepage**: https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/web-push
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Types**: `index.d.ts`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `@types/web-push` | `sendNotification` | `(subscription: PushSubscription, payload?: string \| Buffer<ArrayBufferLike> \| null \| undefined, options?: RequestOptions \| undefined) => Promise<SendResult>` | To send a push notification call this method with a subscription, optional payload and any options. Note: you don't need to define a payload, and this method will work without a GC |
| `@types/web-push` | `generateVAPIDKeys` | `() => VapidKeys` | Generate VAPID keys. |
| `@types/web-push` | `setGCMAPIKey` | `(apiKey: string \| null) => void` | This method expects the GCM API key that is linked to the gcm_sender_id in your web app manifest. You can use a GCM API Key from the Google Developer Console or the Cloud Messaging |
| `@types/web-push` | `encrypt` | `(userPublicKey: string, userAuth: string, payload: string \| Buffer<ArrayBufferLike>, contentEncoding: ContentEncoding) => EncryptionResult` | Encrypts the payload according to the Message Encryption for Web Push standard. (sendNotification will automatically encrypt the payload for you, so if you use sendNotification() y |
| `@types/web-push` | `getVapidHeaders` | `(audience: string, subject: string, publicKey: string, privateKey: string, contentEncoding: "aes128gcm", expiration?: number \| undefined) => { Authorization: string; }` | This method takes the required VAPID parameters and returns the required header to be added to a Web Push Protocol Request. |
| `@types/web-push` | `generateRequestDetails` | `(subscription: PushSubscription, payload?: null \| undefined, options?: RequestOptions \| undefined) => RequestDetails & { body: null; }` | Note: When calling generateRequestDetails() the payload argument does not need to be defined, passing in null will return no body and exclude any unnecessary headers. Headers relat |
| `@types/web-push` | `setVapidDetails` | `(subject: string, publicKey: string, privateKey: string) => void` | When making requests where you want to define VAPID details, call this method before sendNotification() or pass in the details and options to sendNotification. |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@types/web-push` | `WebPushError` | `(message: string, statusCode: number, headers: Headers, body: string, endpoint: string) => WebPushError` | `message`, `statusCode`, `headers`, `body`, `endpoint` | Error thrown when sendNotification() receives a non-200 status code from the push endpoint. |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `@types/web-push` | `supportedContentEncodings` | `{ readonly AES_GCM: "aesgcm" & ContentEncoding; readonly AES_128_GCM: "aws128gcm" & ContentEncodi...` | Map of valid content encodings. |
| `@types/web-push` | `supportedUrgency` | `{ readonly VERY_LOW: "very-low" & Urgency; readonly LOW: "low" & Urgency; readonly NORMAL: "norma...` | Map of valid urgency values. |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `@types/web-push` | `ContentEncoding` | Valid content encodings used by encrypt(), getVapidHeaders(), generateRequestDetails() and sendNotification(). |
| `@types/web-push` | `Urgency` | Valid urgency used by RequestOptions. |
| `@types/web-push` | `EncryptionResult` | Returned by encrypt() on success. |
| `@types/web-push` | `VapidKeys` | A private/public key pair for use with VAPID methods. |
| `@types/web-push` | `PushSubscription` | Configuration for a Push Subscription. This can be obtained on the frontend by calling serviceWorkerRegistration.pushManager.subscribe(). The expected format is the same output as  |
| `@types/web-push` | `Headers` | — |
| `@types/web-push` | `HttpsProxyAgentOptions` | Options which can be passed to the https-proxy-agent constructor. These are the usual http.Agent constructor options, and some additional properties: headers - Object containing ad |
| `@types/web-push` | `RequestOptions` | Options for configuring the outgoing request in generateRequestDetails() or sendNotification(). |
| `@types/web-push` | `RequestDetails` | An object containing all the details needed to make a network request. Buffer is null unless a payload was passed into generateRequestDetails(). |
| `@types/web-push` | `SendResult` | If calling sendNotification() was successful, this result contains the response from the push endpoint. |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
