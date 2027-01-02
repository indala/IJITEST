# `nodemailer`

- **Installed Version**: `11.4.1` (`package.json` range: `^11.4.1`)
- **Dependency Type**: `dependency`
- **Description**: Easy as cake e-mail sending from your Node.js applications
- **License**: `MIT-0`
- **Homepage**: https://nodemailer.com/
- **Project Usage**: Imported in **2** file(s)

## Package Entrypoints & Exports

- **Main**: `./dist/cjs/nodemailer.js`
- **Export Subpaths**: `nodemailer`, `nodemailer/lib/addressparser`, `nodemailer/lib/base64`, `nodemailer/lib/dkim`, `nodemailer/lib/fetch`, `nodemailer/lib/json-transport`, `nodemailer/lib/mail-composer`, `nodemailer/lib/mailer`, `nodemailer/lib/mime-funcs`, `nodemailer/lib/mime-node`, `nodemailer/lib/punycode`, `nodemailer/lib/qp`, `nodemailer/lib/sendmail-transport`, `nodemailer/lib/ses-transport`, `nodemailer/lib/shared`, `nodemailer/lib/smtp-connection`, `nodemailer/lib/smtp-pool`, `nodemailer/lib/smtp-transport`, `nodemailer/lib/stream-transport`, `nodemailer/lib/well-known`

## Usage in This Repository

- **Imported Subpaths**: `nodemailer`
- **Files**:
  - `src/lib/gate-f-mysql.integration.test.ts`
  - `src/lib/mail.ts`

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/lib/gate-f-mysql.integration.test.ts` | `nodemailer` | `nodemailer` |
| `src/lib/mail.ts` | `nodemailer` | `'server-only' import nodemailer` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `nodemailer` | `createTransport` | `(transporter: SMTPPool \| (SMTPPoolOptions & { pool: true; }), defaults?: SendMailOptions \| undefined) => Mail<SMTPSentMessageInfo, SMTPPoolOptions>` | Creates a transporter object for sending e-mails |
| `nodemailer` | `createTestAccount` | `(callback: TestAccountCallback) => void` | Creates a test account from the Ethereal service (https://ethereal.email) |
| `nodemailer` | `getTestMessageUrl` | `(info?: false \| { response?: any; } \| null \| undefined) => string \| false` | Resolves the Ethereal web URL for a message sent through an Ethereal test account |
| `nodemailer/lib/addressparser` | `default` | `(str: string \| null \| undefined, options: AddressParserOptions & { flatten: true; }) => MailboxAddress[]` | Parses structured e-mail addresses from an address field Example: 'Name <address@domain>' will be converted to [{name: 'Name', address: 'address@domain'}] An entry that is not an a |
| `nodemailer/lib/base64` | `encode` | `(buffer: any) => string` | Encodes a Buffer into a base64 encoded string |
| `nodemailer/lib/base64` | `wrap` | `(str: string, lineLength?: number \| false \| undefined) => string` | Adds soft line breaks to a base64 string |
| `nodemailer/lib/fetch` | `default` | `(url: string, options?: FetchOptions \| undefined) => FetchResponse` | Type aliases in the layout of |
| `nodemailer/lib/mime-funcs` | `isPlainText` | `(value: unknown, isParam?: boolean \| undefined) => boolean` | Checks if a value is plaintext string (uses only printable 7bit chars) When isParam is set the value is destined for a header parameter, so HT, CR and LF are not plaintext either:  |
| `nodemailer/lib/mime-funcs` | `quoteString` | `(value?: string \| undefined) => string` | Wraps a value into a quoted-string. Inside one a quote would end the string early and a backslash would escape whatever follows it, so both go out as quoted-pairs. |
| `nodemailer/lib/mime-funcs` | `hasLongerLines` | `(str: string, lineLength: number) => boolean` | Checks if a multi line string containes lines longer than the selected value. Useful when detecting if a mail message needs any processing at all: if only plaintext characters are  |
| `nodemailer/lib/mime-funcs` | `encodeWord` | `(data: any, mimeWordEncoding?: string \| undefined, maxLength?: number \| undefined) => string` | Encodes a string or an Buffer to an UTF-8 MIME Word (rfc2047) |
| `nodemailer/lib/mime-funcs` | `encodeWords` | `(value: string, mimeWordEncoding?: string \| undefined, maxLength?: number \| undefined, encodeAll?: boolean \| undefined) => string` | Finds word sequences with non ascii text, and words that look like an invalid encoded-word, and converts these to mime words. A valid encoded-word is passed through as it is. |
| `nodemailer/lib/mime-funcs` | `buildHeaderValue` | `(structured: StructuredHeaderValue) => string` | Joins parsed header value together as 'value; param1=value1; param2=value2' PS: We are following RFC 822 for the list of special characters that we need to keep in quotes. Refer: h |
| `nodemailer/lib/mime-funcs` | `buildHeaderParam` | `(key: string, data: any, maxLength?: number \| undefined) => EncodedHeaderParam[]` | Encodes a string or an Buffer to an UTF-8 Parameter Value Continuation encoding (rfc2231) Useful for splitting long parameter values. For example title="unicode string" becomes tit |
| `nodemailer/lib/mime-funcs` | `parseHeaderValue` | `(str: string, options?: ParseHeaderValueOptions \| undefined) => ParsedHeaderValue` | Parses a header value with key=value arguments into a structured object. parseHeaderValue('content-type: text/plain; CHARSET='UTF-8'') -> { 'value': 'text/plain', 'params': { 'char |
| `nodemailer/lib/mime-funcs` | `detectExtension` | `(mimeType?: string \| false \| undefined) => string` | Returns file extension for a content type string. If no suitable extensions are found, 'bin' is used as the default extension |
| `nodemailer/lib/mime-funcs` | `detectMimeType` | `(extension?: string \| false \| undefined) => string` | Returns content type for a file extension. If no suitable content types are found, 'application/octet-stream' is used as the default content type |
| `nodemailer/lib/mime-funcs` | `foldLines` | `(str: string, lineLength?: number \| undefined, afterSpace?: boolean \| undefined) => string` | Folds long lines, useful for folding header lines (afterSpace=false) and flowed text (afterSpace=true) |
| `nodemailer/lib/mime-funcs` | `splitMimeEncodedString` | `(str: string, maxlen?: number \| undefined) => string[]` | Splits a mime encoded string. Needed for dividing mime words into smaller chunks |
| `nodemailer/lib/mime-funcs` | `encodeURICharComponent` | `(chr: string) => string` | — |
| `nodemailer/lib/mime-funcs` | `safeEncodeURIComponent` | `(str: string) => string` | — |
| `nodemailer/lib/punycode` | `decode` | `(input: string) => string` | Converts a Punycode string of ASCII-only symbols to a string of Unicode symbols. |
| `nodemailer/lib/punycode` | `encode` | `(input: string) => string` | Converts a string of Unicode symbols (e.g. a domain name label) to a Punycode string of ASCII-only symbols. |
| `nodemailer/lib/punycode` | `toASCII` | `(input: string) => string` | Converts a Unicode string representing a domain name or an email address to Punycode. Only the non-ASCII parts of the domain name will be converted, i.e. it doesn't matter if you c |
| `nodemailer/lib/punycode` | `toUnicode` | `(input: string) => string` | Converts a Punycode string representing a domain name or an email address to Unicode. Only the Punycoded parts of the input will be converted, i.e. it doesn't matter if you call it |
| `nodemailer/lib/qp` | `encode` | `(buffer: any) => string` | — |
| `nodemailer/lib/qp` | `wrap` | `(str: string, lineLength?: number \| undefined) => string` | Adds soft line breaks to a Quoted-Printable string |
| `nodemailer/lib/shared` | `resolveContent` | `(data: { [key: string]: any; }, key: string \| number, callback: ResolveContentCallback) => void` | Resolves a String or a Buffer value for content value. Useful if the value is a Stream or a file or an URL. If the value is a Stream, overwrites the stream object with the resolved |
| `nodemailer/lib/shared` | `recordStreamErrors` | `(stream: Readable) => void` | Keeps the first error a content stream emits before it is read, so the error is reported when the stream is read instead of being thrown as unhandled. The listener stays attached f |
| `nodemailer/lib/shared` | `destroyStream` | `(value: unknown) => void` | Destroys a value if it is a readable stream that was not destroyed yet |
| `nodemailer/lib/shared` | `unreadableStreamError` | `(stream: Readable) => NodemailerError \| null` | Tells why a stream can not be read from start to end anymore. A stream that ended or was destroyed before anyone read it would never emit 'end' to a new reader, or, when piped, wou |
| `nodemailer/lib/shared` | `resolveStream` | `(stream: Readable, callback: (err: Error \| null, value?: any) => void) => void` | Streams a stream value into a Buffer |
| `nodemailer/lib/shared` | `normalizeDomain` | `(domain: string, toUnicode: boolean) => string` | Encodes a domain the way browsers, the WHATWG URL Standard and DNS facing resolvers do, which is with UTS-46 mapping applied before the Punycode step. The bundled codec is plain RF |
| `nodemailer/lib/shared` | `isProtoKey` | `(key: string) => boolean` | Detects a key that can not be copied onto a plain object with `target[key] = value`. "__proto__" is the only one: assigning it runs the inherited setter and replaces the prototype  |
| `nodemailer/lib/shared` | `copyOwnKeys` | `(target: T, source: object \| null \| undefined, skip?: ((key: string) => boolean) \| undefined) => T` | Copies own enumerable keys from a source object to a target object. Every copy that walks the keys of user supplied data goes through here, see isProtoKey. |
| `nodemailer/lib/shared` | `hidePolluted` | `(options: T) => T` | Hides the options that only a polluted Object.prototype sets from code that reads them as plain properties |
| `nodemailer/lib/shared` | `isSet` | `(options: object \| null \| undefined, key: string) => boolean` | Checks if somebody who configured the transporter set an option. The options may be an instance of a class or inherit from other options, so an inherited key counts. What sits on O |
| `nodemailer/lib/shared` | `readOption` | `(options: T, key: K) => T[K] \| undefined` | Reads an option that isSet() accepts |
| `nodemailer/lib/shared` | `resolveHostname` | `(options: ResolveHostnameOptions \| undefined, callback: (err: Error \| null, result?: ResolvedHostname \| undefined) => void) => void` | — |
| `nodemailer/lib/shared` | `parseConnectionUrl` | `(str?: string \| null \| undefined) => ConnectionUrlOptions` | Parses connection url to a structured configuration object. Only the query parameters that have `url` set in ./config.ts are used |
| `nodemailer/lib/shared` | `getLogger` | `(options?: GetLoggerOptions \| undefined, defaults?: LogEntry \| undefined) => Logger` | Returns a bunyan-compatible logger interface. Uses either provided logger or creates a default console logger |
| `nodemailer/lib/shared` | `callbackPromise` | `(resolve: (...args: any[]) => void, reject: (reason?: any) => void) => (...args: any[]) => void` | Wrapper for creating a callback that either resolves or rejects a promise based on input |
| `nodemailer/lib/shared` | `parseDataURI` | `(uri: unknown) => ParsedDataURI \| null` | — |
| `nodemailer/lib/shared` | `getSourceFilename` | `(source?: string \| false \| null \| undefined) => string` | The file name for an attachment that was given none, the last segment of its path or URL. Recipients see it, so nothing but the path of a URL may end up in it: the user name, the p |
| `nodemailer/lib/shared` | `assign` | `(...args: (false \| { [key: string]: any; } \| null \| undefined)[]) => { [key: string]: any; }` | Copies properties from source objects to target objects |
| `nodemailer/lib/shared` | `normalizeTransportOptions` | `(options: T) => T` | Prepares an options object that has no connection url, see normalizeOptions in ./config.ts |
| `nodemailer/lib/shared` | `resolveTransportOptions` | `(input: string \| object, preferUrlService?: boolean \| undefined) => { [key: string]: any; }` | Builds the options of a transport from the places they can come from: the options object, the connection url, which wins over it but can not switch off its protections, and the set |
| `nodemailer/lib/shared` | `resolveSMTPOptions` | `(options: string \| object) => { [key: string]: any; }` | The options of an SMTP transport, see resolveTransportOptions |
| `nodemailer/lib/shared` | `encodeXText` | `(str: string) => string` | — |
| `nodemailer/lib/well-known` | `default` | `(key: string) => false \| WellKnownService` | Resolves SMTP config for given key. Key can be a name (like 'Gmail'), alias (like 'Google Mail') or an email address (like 'test@googlemail.com'). |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `nodemailer` | `Mail` | `(transporter: Transport<T, D>, options?: D \| undefined, defaults?: SendMailOptions \| undefined) => Mail<T, D>` | `T`, `D`, `options`, `meta`, `dkim`, `transporter`, `logger`, `close`, `isIdle`, `verify`, `getSocket`, `use`, `sendMail`, `getVersionString`, `setupProxy` | Creates an object for exposing the Mail API |
| `nodemailer` | `MailMessage` | `(mailer: Mail<T, TransportOptions>, data?: SendMailOptions \| undefined) => MailMessage<T>` | `T`, `mailer`, `data`, `message`, `resolveContent`, `resolveAll`, `releaseStreams`, `normalize`, `setMailerHeader`, `setPriorityHeaders`, `setListHeaders` | — |
| `nodemailer/lib/base64` | `Encoder` | `(options?: EncoderOptions \| undefined) => Encoder` | `options`, `inputBytes`, `outputBytes` | Creates a transform stream for encoding data to base64 encoding The output is the same as `wrap(encode(input), lineLength)` no matter how the input is split into chunks: every line |
| `nodemailer/lib/dkim` | `default` | `(options: DKIMOptions) => DKIM` | `options`, `keys`, `sign` | Type aliases in the layout of |
| `nodemailer/lib/json-transport` | `default` | `(options?: JSONTransportOptions \| undefined) => JSONTransport` | `mailer`, `options`, `name`, `version`, `logger`, `send` | Generates a Transport object to generate JSON output Type aliases in the layout of |
| `nodemailer/lib/mail-composer` | `default` | `(mail?: MailComposerOptions \| undefined) => MailComposer` | `mail`, `message`, `compile`, `getAttachments`, `getAlternatives` | Type alias in the layout of the other modules (@types/nodemailer had no namespace for MailComposer) |
| `nodemailer/lib/mailer` | `MailMessage` | `(mailer: Mail<T, TransportOptions>, data?: SendMailOptions \| undefined) => MailMessage<T>` | `T`, `mailer`, `data`, `message`, `resolveContent`, `resolveAll`, `releaseStreams`, `normalize`, `setMailerHeader`, `setPriorityHeaders`, `setListHeaders` | — |
| `nodemailer/lib/mailer` | `default` | `(transporter: Transport<T, D>, options?: D \| undefined, defaults?: SendMailOptions \| undefined) => Mail<T, D>` | `T`, `D`, `options`, `meta`, `dkim`, `transporter`, `logger`, `close`, `isIdle`, `verify`, `getSocket`, `use`, `sendMail`, `getVersionString`, `setupProxy` | Creates an object for exposing the Mail API |
| `nodemailer/lib/mime-node` | `default` | `(contentType?: string \| false \| undefined, options?: MimeNodeOptions \| undefined) => MimeNode` | `nodeCounter`, `baseBoundary`, `boundaryPrefix`, `disableFileAccess`, `disableUrlAccess`, `normalizeHeaderKey`, `date`, `rootNode`, `keepBcc`, `textEncoding`, `parentNode`, `hostname`, `newline`, `childNodes`, `filename` | Creates a new mime tree node. Assumes 'multipart/*' as the content type if it is a branch, anything else counts as leaf. If rootNode is missing from the options, assumes this is th |
| `nodemailer/lib/qp` | `Encoder` | `(options?: QPEncoderOptions \| undefined) => Encoder` | `options`, `inputBytes`, `outputBytes` | Creates a transform stream for encoding data to Quoted-Printable encoding |
| `nodemailer/lib/sendmail-transport` | `default` | `(options?: string \| SendmailTransportOptions \| undefined) => SendmailTransport` | `mailer`, `options`, `name`, `version`, `path`, `args`, `logger`, `winbreak`, `send` | Generates a Transport object for Sendmail Possible options can be the following: * **path** optional path to sendmail binary * **newline** either 'windows' or 'unix' * **args** an  |
| `nodemailer/lib/ses-transport` | `default` | `(options: SESTransportOptions) => SESTransport` | `mailer`, `options`, `ses`, `name`, `version`, `logger`, `getRegion`, `send`, `verify` | Generates a Transport object for AWS SES Type aliases in the layout of |
| `nodemailer/lib/smtp-connection` | `default` | `(options?: SMTPConnectionOptions \| undefined) => SMTPConnection` | `id`, `stage`, `options`, `secureConnection`, `alreadySecured`, `port`, `host`, `servername`, `allowInternalNetworkInterfaces`, `name`, `logger`, `customAuth`, `version`, `authenticated`, `destroyed` | Generates a SMTP connection object Optional options object takes the following possible properties: * **port** - is the port to connect to (defaults to 587 or 465) * **host** - is  |
| `nodemailer/lib/smtp-pool` | `default` | `(options?: string \| SMTPPoolOptions \| undefined) => SMTPPool` | `supportsAbortSignal`, `options`, `logger`, `name`, `version`, `idling`, `mailer`, `getSocket`, `send`, `close`, `isIdle`, `pendingCount`, `verify` | Creates a SMTP pool transport object for Nodemailer Type aliases in the layout of |
| `nodemailer/lib/smtp-transport` | `default` | `(options?: string \| SMTPTransportOptions \| undefined) => SMTPTransport` | `supportsAbortSignal`, `options`, `logger`, `name`, `version`, `auth`, `mailer`, `getSocket`, `getAuth`, `send`, `verify`, `close` | Creates a SMTP transport object for Nodemailer Type aliases in the layout of |
| `nodemailer/lib/stream-transport` | `default` | `(options?: StreamTransportOptions \| undefined) => StreamTransport` | `mailer`, `options`, `name`, `version`, `logger`, `winbreak`, `send` | Generates a Transport object for streaming Possible options can be the following: * **buffer** if true, then returns the message as a Buffer object instead of a stream * **newline* |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `nodemailer` | `default` | `{ createTransport: typeof createTransport; createTestAccount: typeof createTestAccount; getTestMe...` | — |
| `nodemailer/lib/punycode` | `version` | `"2.3.1"` | A string representing the current Punycode.js version number. |
| `nodemailer/lib/punycode` | `ucs2` | `{ decode: typeof ucs2decode; encode: (codePoints: number[]) => string; }` | An object of methods to convert from JavaScript's internal character representation (UCS-2) to Unicode code points, and back. |
| `nodemailer/lib/shared` | `networkInterfaces` | `any` | — |
| `nodemailer/lib/shared` | `dnsCache` | `Map<string, DnsCacheEntry>` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `nodemailer` | `TestAccountService` | Connection details of a service endpoint of an Ethereal test account |
| `nodemailer` | `TestAccount` | Ethereal test account returned by createTestAccount() |
| `nodemailer` | `TestAccountCallback` | Callback for createTestAccount() |
| `nodemailer` | `TransportConfig` | Configuration object of any of the bundled transports |
| `nodemailer` | `MailDefaults` | Default message fields, the third argument of createTransport. Applied to every message for the fields the message does not set itself, the headers are merged one by one |
| `nodemailer` | `SentMessageInfo` | The base shape of the object a transport hands back for a sent message. Every bundled transport sets the envelope and the Message-ID, the rest depends on the transport. The index s |
| `nodemailer` | `Transport` | A transport as consumed by Mail: any object with a name, a version and a send method works, the rest is optional. Mail forwards its close, isIdle and verify calls to the methods of |
| `nodemailer` | `TransportOptions` | Transport configuration as read by Mail itself. The transport reads its own options from the same object, see the transport for those |
| `nodemailer` | `SendMailOptions` | The message data accepted by sendMail. MailComposerOptions describes the fields the MIME tree is built from, the fields below are the ones the mailer reads on top of those |
| `nodemailer` | `Transporter` | The transporter object createTransport returns, a Mail instance wrapping a transport. D is the options type of the transport, it types the options field of the transporter |
| `nodemailer` | `NodemailerError` | An Error together with the properties Nodemailer attaches to the errors it hands to callers. Every property is optional, the set that is present depends on where the error originat |
| `nodemailer` | `ErrorCode` | Union of all known Nodemailer error codes |
| `nodemailer` | `TransportCallback` | The callback Nodemailer hands to a transport's send(), which the transport calls when it is done. Any falsy error means success, so a transport may report it with undefined as well |
| `nodemailer` | `MailMessageData` | The message data as held by a MailMessage: the options the caller passed to sendMail with the transporter defaults applied. resolveAll rewrites the content and address fields in pl |
| `nodemailer` | `PluginFunction` | A plugin registered with use(): receives the message and a callback to call once done |
| `nodemailer` | `VerifyCallback` | Callback for verify(), success is true once the transport accepted the configuration. Declared with a required success value, the way |
| `nodemailer` | `MailComposerOptions` | Mail options, the message data MailComposer builds the MIME tree from. The address fields, subject, messageId, date, inReplyTo and references become headers of the root node. Some  |
| `nodemailer` | `Attachment` | An attachment, the shape of the attachments entries |
| `nodemailer` | `AttachmentLike` | A content element, the shape of the text, html, watchHtml, amp and alternatives values. The content is either given in `content`, read from `path` or `href`, or `raw` supplies a pr |
| `nodemailer` | `IcalAttachment` | The icalEvent value as an object |
| `nodemailer` | `ListHeaders` | The list value: List-* headers keyed by the part after "List-" (help, unsubscribe, subscribe, post, owner, archive, id). The values of an array are joined into one header, as each  |
| `nodemailer` | `Otp` | The otp value: a one-time passcode and the origin it is bound to, sent as the OTP-Token header (draft-goto-otp-token) |
| `nodemailer` | `Address` | An address object as accepted in address headers and produced by getAddresses. Either a mailbox with an address or a group holding a list of addresses |
| `nodemailer` | `Headers` | Several headers at once, as accepted by setHeader and addHeader: a single {key, value} pair, a list of them, or an object keyed by header name |
| `nodemailer` | `SMTPConnectionOptions` | Options for the SMTP connection, see the SMTPConnection class description |
| `nodemailer` | `SMTPConnectionAuth` | Authentication data for login() |
| `nodemailer` | `SMTPEnvelope` | Envelope object accepted by send() |
| `nodemailer` | `SMTPEnvelopeDsn` | DSN parameters for the envelope (RFC 3461) |
| `nodemailer` | `DKIMOptions` | Options for the DKIM signer |
| `nodemailer` | `XOAuth2Options` | Client information for token generation |
| `nodemailer` | `XOAuth2Token` | The object emitted with the 'token' event once a new access token has been generated |
| `nodemailer` | `SMTPTransportOptions` | Options for the SMTP transport, the connection options plus the transport level settings |
| `nodemailer` | `SMTPSentMessageInfo` | Result of a sent message, the connection result plus the envelope and the Message-ID |
| `nodemailer` | `SMTPPoolOptions` | Options for the pooled SMTP transport, the SMTP transport options plus the pool settings |
| `nodemailer` | `SMTPPoolSentMessageInfo` | Result of a message sent through the pool, same as for the SMTP transport |
| `nodemailer` | `SendmailTransportOptions` | Options for the Sendmail transport |
| `nodemailer` | `SendmailSentMessageInfo` | The value the Sendmail transport hands to the send callback |
| `nodemailer` | `StreamTransportOptions` | Options for the Stream transport |
| `nodemailer` | `StreamSentMessageInfo` | The value the Stream transport hands to the send callback |
| `nodemailer` | `JSONTransportOptions` | Options for the JSON transport |
| `nodemailer` | `JSONSentMessageInfo` | The value the JSON transport hands to the send callback. M is the type of the message field: a JSON string by default, the message object itself when skipEncoding is set |
| `nodemailer` | `JSONSentMessageObjectInfo` | The value the JSON transport hands to the send callback when skipEncoding is set: the message field holds the message object. Typed loosely so that a transporter created with skipE |
| `nodemailer` | `SESTransportOptions` | Options for the SES transport |
| `nodemailer` | `SESSentMessageInfo` | The value the SES transport hands to the send callback |
| `nodemailer/lib/addressparser` | `AddressParserOptions` | Options for addressparser |

_Showing first 45 of 252 exported types/interfaces._

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
