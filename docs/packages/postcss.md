# `postcss`

- **Installed Version**: `8.5.35` (`package.json` range: `^8.5.35`)
- **Dependency Type**: `devDependency`
- **Description**: Tool for transforming styles with JS plugins
- **License**: `MIT`
- **Homepage**: https://postcss.org/
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Main**: `./lib/postcss.js`
- **Types**: `./lib/postcss.d.ts`
- **Export Subpaths**: `postcss`, `postcss/lib/at-rule`, `postcss/lib/comment`, `postcss/lib/container`, `postcss/lib/css-syntax-error`, `postcss/lib/declaration`, `postcss/lib/fromJSON`, `postcss/lib/input`, `postcss/lib/lazy-result`, `postcss/lib/no-work-result`, `postcss/lib/list`, `postcss/lib/map-generator`, `postcss/lib/node`, `postcss/lib/parse`, `postcss/lib/parser`, `postcss/lib/postcss`, `postcss/lib/previous-map`, `postcss/lib/processor`, `postcss/lib/result`, `postcss/lib/root`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `postcss` | `comment` | `(defaults?: CommentProps \| undefined) => Comment_` | Creates a new `Comment` node. |
| `postcss` | `atRule` | `(defaults?: AtRuleProps \| undefined) => AtRule_` | Creates a new `AtRule` node. |
| `postcss` | `decl` | `(defaults?: DeclarationProps \| undefined) => Declaration_` | Creates a new `Declaration` node. |
| `postcss` | `rule` | `(defaults?: RuleProps \| undefined) => Rule_` | Creates a new `Rule` node. |
| `postcss` | `root` | `(defaults?: RootProps \| undefined) => Root_` | Creates a new `Root` node. |
| `postcss` | `document` | `(defaults?: DocumentProps \| undefined) => Document_` | Creates a new `Document` node. |
| `postcss` | `stringify` | `(node: AnyNode, builder: Builder) => void` | Default function to convert a node tree into a CSS string. |
| `postcss` | `parse` | `(css: string \| { toString(): string; }, opts?: Pick<ProcessOptions<Root_ \| Document_>, "document" \| "from" \| "map" \| "unsafeMap"> \| un...) => Root_` | Parses source css and returns a new `Root` or `Document` node, which contains the source CSS nodes. ```js // Simple CSS concatenation with source map support const root1 = postcss. |
| `postcss` | `fromJSON` | `(data: object) => Node` | Rehydrate a JSON AST (from `Node#toJSON`) back into the AST classes. ```js const json = root.toJSON() // save to file, send by network, etc const root2 = postcss.fromJSON(json) ``` |
| `postcss` | `default` | `(plugins?: readonly AcceptedPlugin[] \| undefined) => Processor_` | Create a new `Processor` instance that will apply `plugins` as CSS processors. ```js let postcss = require('postcss') postcss(plugins).process(css, { from, to }).then(result => { c |
| `postcss/lib/postcss` | `comment` | `(defaults?: CommentProps \| undefined) => Comment_` | Creates a new `Comment` node. |
| `postcss/lib/postcss` | `atRule` | `(defaults?: AtRuleProps \| undefined) => AtRule_` | Creates a new `AtRule` node. |
| `postcss/lib/postcss` | `decl` | `(defaults?: DeclarationProps \| undefined) => Declaration_` | Creates a new `Declaration` node. |
| `postcss/lib/postcss` | `rule` | `(defaults?: RuleProps \| undefined) => Rule_` | Creates a new `Rule` node. |
| `postcss/lib/postcss` | `root` | `(defaults?: RootProps \| undefined) => Root_` | Creates a new `Root` node. |
| `postcss/lib/postcss` | `document` | `(defaults?: DocumentProps \| undefined) => Document_` | Creates a new `Document` node. |
| `postcss/lib/postcss` | `stringify` | `(node: AnyNode, builder: Builder) => void` | Default function to convert a node tree into a CSS string. |
| `postcss/lib/postcss` | `parse` | `(css: string \| { toString(): string; }, opts?: Pick<ProcessOptions<Root_ \| Document_>, "document" \| "from" \| "map" \| "unsafeMap"> \| un...) => Root_` | Parses source css and returns a new `Root` or `Document` node, which contains the source CSS nodes. ```js // Simple CSS concatenation with source map support const root1 = postcss. |
| `postcss/lib/postcss` | `fromJSON` | `(data: object) => Node` | Rehydrate a JSON AST (from `Node#toJSON`) back into the AST classes. ```js const json = root.toJSON() // save to file, send by network, etc const root2 = postcss.fromJSON(json) ``` |
| `postcss/lib/postcss` | `default` | `(plugins?: readonly AcceptedPlugin[] \| undefined) => Processor_` | Create a new `Processor` instance that will apply `plugins` as CSS processors. ```js let postcss = require('postcss') postcss(plugins).process(css, { from, to }).then(result => { c |

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `postcss` | `AtRule` | `(defaults?: AtRuleProps \| undefined) => AtRule_` | `nodes`, `parent`, `raws`, `type`, `name`, `params`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | Represents an at-rule. ```js Once (root, { AtRule }) { let media = new AtRule({ name: 'media', params: 'print' }) media.append(…) root.append(media) } ``` If it’s followed in the C |
| `postcss` | `Comment` | `(defaults?: CommentProps \| undefined) => Comment_` | `parent`, `raws`, `type`, `text`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS comments](https://developer.mozilla.org/en-US/docs/Web/CSS/Comments) ```js Once (root, { Comment }) { const note = new Comment({ text: 'Note |
| `postcss` | `Container` | `(defaults?: object \| undefined) => Container_<Child>` | `Child`, `nodes`, `first`, `last`, `append`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `each`, `every`, `index`, `insertAfter`, `insertBefore`, `prepend` | The `Root`, `AtRule`, and `Rule` container nodes inherit some common methods to help work with their children. Note that all containers can store any content. If you write a rule i |
| `postcss` | `CssSyntaxError` | `(message: string, lineOrStartPos?: number \| RangePosition \| undefined, columnOrEndPos?: number \| RangePosition \| undefined, source?: string \| undefined, file?: string \| undefined, plugin?: string \| undefined) => CssSyntaxError_` | `column`, `endColumn`, `endLine`, `file`, `input`, `line`, `message`, `name`, `plugin`, `reason`, `source`, `stack`, `showSourceCode`, `toString` | The CSS parser throws this error for broken CSS. Custom parsers can throw this error for broken custom syntax using the `Node#error` method. PostCSS will use the input source map t |
| `postcss` | `Declaration` | `(defaults?: DeclarationProps \| undefined) => Declaration_` | `parent`, `raws`, `type`, `important`, `prop`, `value`, `variable`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS declarations](https://developer.mozilla.org/en-US/docs/Web/CSS/Syntax#css_declarations) ```js Once (root, { Declaration }) { const color = n |
| `postcss` | `Document` | `(defaults?: DocumentProps \| undefined) => Document_` | `nodes`, `parent`, `type`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `toResult` | Represents a file and contains all its parsed nodes. **Experimental:** some aspects of this node could change within minor or patch version releases. ```js const document = htmlPar |
| `postcss` | `Input` | `(css: string, opts?: ProcessOptions<Root_ \| Document_> \| undefined) => Input_` | `css`, `document`, `file`, `hasBOM`, `id`, `map`, `from`, `error`, `fromLineAndColumn`, `fromOffset`, `origin`, `toJSON` | Represents the source CSS. ```js const root = postcss.parse(css, { from: file }) const input = root.source.input ``` |
| `postcss` | `Node` | `(defaults?: object \| undefined) => Node` | — | — |
| `postcss` | `Processor` | `(plugins?: readonly AcceptedPlugin[] \| undefined) => Processor_` | `plugins`, `version`, `process`, `use` | Contains plugins to process CSS. Create one `Processor` instance, initialize its plugins, and then use that instance on numerous CSS files. ```js const processor = postcss([autopre |
| `postcss` | `Result` | `(processor: Processor_, root: RootNode, opts: ResultOptions) => Result_<RootNode>` | `RootNode`, `css`, `lastPlugin`, `map`, `messages`, `opts`, `processor`, `root`, `content`, `toString`, `warn`, `warnings` | Provides the result of the PostCSS transformations. A Result instance is returned by `LazyResult#then` or `Root#toResult` methods. ```js postcss([autoprefixer]).process(css).then(r |
| `postcss` | `Root` | `(defaults?: RootProps \| undefined) => Root_` | `nodes`, `parent`, `raws`, `type`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `toResult` | Represents a CSS file and contains all its parsed nodes. ```js const root = postcss.parse('a{color:black} b{z-index:2}') root.type //=> 'root' root.nodes.length //=> 2 ``` |
| `postcss` | `Rule` | `(defaults?: RuleProps \| undefined) => Rule_` | `nodes`, `parent`, `raws`, `type`, `selector`, `selectors`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | Represents a CSS rule: a selector followed by a declaration block. ```js Once (root, { Rule }) { let a = new Rule({ selector: 'a' }) a.append(…) root.append(a) } ``` ```js const ro |
| `postcss` | `Warning` | `(text: string, opts?: WarningOptions \| undefined) => Warning_` | `column`, `endColumn`, `endLine`, `line`, `node`, `plugin`, `text`, `type`, `toString` | Represents a plugin’s warning. It can be created using `Node#warn`. ```js if (decl.important) { decl.warn(result, 'Avoid !important', { word: '!important' }) } ``` |
| `postcss` | `LazyResult` | `(processor: Processor_, css: string, opts: ResultOptions) => LazyResult_<RootNode>` | `RootNode`, `catch`, `finally`, `then`, `content`, `css`, `map`, `messages`, `opts`, `processor`, `root`, `async`, `sync`, `toString`, `warnings` | A Promise proxy for the result of PostCSS transformations. A `LazyResult` instance is returned by `Processor#process`. ```js const lazy = postcss([autoprefixer]).process(css) ``` |
| `postcss/lib/at-rule` | `default` | `(defaults?: AtRuleProps \| undefined) => AtRule_` | `nodes`, `parent`, `raws`, `type`, `name`, `params`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | Represents an at-rule. ```js Once (root, { AtRule }) { let media = new AtRule({ name: 'media', params: 'print' }) media.append(…) root.append(media) } ``` If it’s followed in the C |
| `postcss/lib/comment` | `default` | `(defaults?: CommentProps \| undefined) => Comment_` | `parent`, `raws`, `type`, `text`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS comments](https://developer.mozilla.org/en-US/docs/Web/CSS/Comments) ```js Once (root, { Comment }) { const note = new Comment({ text: 'Note |
| `postcss/lib/container` | `default` | `(defaults?: object \| undefined) => Container_<Child>` | `Child`, `nodes`, `first`, `last`, `append`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `each`, `every`, `index`, `insertAfter`, `insertBefore`, `prepend` | The `Root`, `AtRule`, and `Rule` container nodes inherit some common methods to help work with their children. Note that all containers can store any content. If you write a rule i |
| `postcss/lib/css-syntax-error` | `default` | `(message: string, lineOrStartPos?: number \| RangePosition \| undefined, columnOrEndPos?: number \| RangePosition \| undefined, source?: string \| undefined, file?: string \| undefined, plugin?: string \| undefined) => CssSyntaxError_` | `column`, `endColumn`, `endLine`, `file`, `input`, `line`, `message`, `name`, `plugin`, `reason`, `source`, `stack`, `showSourceCode`, `toString` | The CSS parser throws this error for broken CSS. Custom parsers can throw this error for broken custom syntax using the `Node#error` method. PostCSS will use the input source map t |
| `postcss/lib/declaration` | `default` | `(defaults?: DeclarationProps \| undefined) => Declaration_` | `parent`, `raws`, `type`, `important`, `prop`, `value`, `variable`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS declarations](https://developer.mozilla.org/en-US/docs/Web/CSS/Syntax#css_declarations) ```js Once (root, { Declaration }) { const color = n |
| `postcss/lib/input` | `default` | `(css: string, opts?: ProcessOptions<Root_ \| Document_> \| undefined) => Input_` | `css`, `document`, `file`, `hasBOM`, `id`, `map`, `from`, `error`, `fromLineAndColumn`, `fromOffset`, `origin`, `toJSON` | Represents the source CSS. ```js const root = postcss.parse(css, { from: file }) const input = root.source.input ``` |
| `postcss/lib/lazy-result` | `default` | `(processor: Processor_, css: string, opts: ResultOptions) => LazyResult_<RootNode>` | `RootNode`, `catch`, `finally`, `then`, `content`, `css`, `map`, `messages`, `opts`, `processor`, `root`, `async`, `sync`, `toString`, `warnings` | A Promise proxy for the result of PostCSS transformations. A `LazyResult` instance is returned by `Processor#process`. ```js const lazy = postcss([autoprefixer]).process(css) ``` |
| `postcss/lib/no-work-result` | `default` | `(processor: Processor_, css: string, opts: ResultOptions) => NoWorkResult_` | `catch`, `finally`, `then`, `content`, `css`, `map`, `messages`, `opts`, `processor`, `root`, `async`, `sync`, `toString`, `warnings` | A Promise proxy for the result of PostCSS transformations. This lazy result instance doesn't parse css unless `NoWorkResult#root` or `Result#root` are accessed. See the example bel |
| `postcss/lib/node` | `default` | `(defaults?: object \| undefined) => Node` | — | — |
| `postcss/lib/postcss` | `AtRule` | `(defaults?: AtRuleProps \| undefined) => AtRule_` | `nodes`, `parent`, `raws`, `type`, `name`, `params`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | Represents an at-rule. ```js Once (root, { AtRule }) { let media = new AtRule({ name: 'media', params: 'print' }) media.append(…) root.append(media) } ``` If it’s followed in the C |
| `postcss/lib/postcss` | `Comment` | `(defaults?: CommentProps \| undefined) => Comment_` | `parent`, `raws`, `type`, `text`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS comments](https://developer.mozilla.org/en-US/docs/Web/CSS/Comments) ```js Once (root, { Comment }) { const note = new Comment({ text: 'Note |
| `postcss/lib/postcss` | `Container` | `(defaults?: object \| undefined) => Container_<Child>` | `Child`, `nodes`, `first`, `last`, `append`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `each`, `every`, `index`, `insertAfter`, `insertBefore`, `prepend` | The `Root`, `AtRule`, and `Rule` container nodes inherit some common methods to help work with their children. Note that all containers can store any content. If you write a rule i |
| `postcss/lib/postcss` | `CssSyntaxError` | `(message: string, lineOrStartPos?: number \| RangePosition \| undefined, columnOrEndPos?: number \| RangePosition \| undefined, source?: string \| undefined, file?: string \| undefined, plugin?: string \| undefined) => CssSyntaxError_` | `column`, `endColumn`, `endLine`, `file`, `input`, `line`, `message`, `name`, `plugin`, `reason`, `source`, `stack`, `showSourceCode`, `toString` | The CSS parser throws this error for broken CSS. Custom parsers can throw this error for broken custom syntax using the `Node#error` method. PostCSS will use the input source map t |
| `postcss/lib/postcss` | `Declaration` | `(defaults?: DeclarationProps \| undefined) => Declaration_` | `parent`, `raws`, `type`, `important`, `prop`, `value`, `variable`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | It represents a class that handles [CSS declarations](https://developer.mozilla.org/en-US/docs/Web/CSS/Syntax#css_declarations) ```js Once (root, { Declaration }) { const color = n |
| `postcss/lib/postcss` | `Document` | `(defaults?: DocumentProps \| undefined) => Document_` | `nodes`, `parent`, `type`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `toResult` | Represents a file and contains all its parsed nodes. **Experimental:** some aspects of this node could change within minor or patch version releases. ```js const document = htmlPar |
| `postcss/lib/postcss` | `Input` | `(css: string, opts?: ProcessOptions<Root_ \| Document_> \| undefined) => Input_` | `css`, `document`, `file`, `hasBOM`, `id`, `map`, `from`, `error`, `fromLineAndColumn`, `fromOffset`, `origin`, `toJSON` | Represents the source CSS. ```js const root = postcss.parse(css, { from: file }) const input = root.source.input ``` |
| `postcss/lib/postcss` | `Node` | `(defaults?: object \| undefined) => Node` | — | — |
| `postcss/lib/postcss` | `Processor` | `(plugins?: readonly AcceptedPlugin[] \| undefined) => Processor_` | `plugins`, `version`, `process`, `use` | Contains plugins to process CSS. Create one `Processor` instance, initialize its plugins, and then use that instance on numerous CSS files. ```js const processor = postcss([autopre |
| `postcss/lib/postcss` | `Result` | `(processor: Processor_, root: RootNode, opts: ResultOptions) => Result_<RootNode>` | `RootNode`, `css`, `lastPlugin`, `map`, `messages`, `opts`, `processor`, `root`, `content`, `toString`, `warn`, `warnings` | Provides the result of the PostCSS transformations. A Result instance is returned by `LazyResult#then` or `Root#toResult` methods. ```js postcss([autoprefixer]).process(css).then(r |
| `postcss/lib/postcss` | `Root` | `(defaults?: RootProps \| undefined) => Root_` | `nodes`, `parent`, `raws`, `type`, `assign`, `clone`, `cloneAfter`, `cloneBefore`, `toResult` | Represents a CSS file and contains all its parsed nodes. ```js const root = postcss.parse('a{color:black} b{z-index:2}') root.type //=> 'root' root.nodes.length //=> 2 ``` |
| `postcss/lib/postcss` | `Rule` | `(defaults?: RuleProps \| undefined) => Rule_` | `nodes`, `parent`, `raws`, `type`, `selector`, `selectors`, `assign`, `clone`, `cloneAfter`, `cloneBefore` | Represents a CSS rule: a selector followed by a declaration block. ```js Once (root, { Rule }) { let a = new Rule({ selector: 'a' }) a.append(…) root.append(a) } ``` ```js const ro |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `postcss` | `list` | `list.List` | — |
| `postcss/lib/postcss` | `list` | `list.List` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `postcss` | `AnyNode` | — |
| `postcss` | `AtRuleProps` | — |
| `postcss` | `ChildNode` | — |
| `postcss` | `ChildProps` | — |
| `postcss` | `CommentProps` | — |
| `postcss` | `ContainerProps` | — |
| `postcss` | `DeclarationProps` | — |
| `postcss` | `DocumentProps` | — |
| `postcss` | `FilePosition` | — |
| `postcss` | `Message` | — |
| `postcss` | `NewChild` | All types that can be passed into container methods to create or add a new child node. |
| `postcss` | `NodeErrorOptions` | — |
| `postcss` | `NodeProps` | Interface represents an interface for an object received as parameter by Node class constructor. |
| `postcss` | `Position` | — |
| `postcss` | `RootProps` | — |
| `postcss` | `RuleProps` | — |
| `postcss` | `Source` | Source represents an interface for the {@link Node.source} property. |
| `postcss` | `WarningOptions` | — |
| `postcss` | `SourceMap` | — |
| `postcss` | `Helpers` | — |
| `postcss` | `Plugin` | — |
| `postcss` | `PluginCreator` | — |
| `postcss` | `Transformer` | — |
| `postcss` | `TransformCallback` | — |
| `postcss` | `OldPlugin` | — |
| `postcss` | `AcceptedPlugin` | — |
| `postcss` | `Parser` | — |
| `postcss` | `Builder` | — |
| `postcss` | `Stringifier` | — |
| `postcss` | `JSONHydrator` | — |
| `postcss` | `Syntax` | — |
| `postcss` | `SourceMapOptions` | — |
| `postcss` | `ProcessOptions` | — |
| `postcss` | `Postcss` | — |
| `postcss/lib/at-rule` | `AtRuleRaws` | — |
| `postcss/lib/at-rule` | `AtRuleProps` | — |
| `postcss/lib/comment` | `CommentRaws` | — |
| `postcss/lib/comment` | `CommentProps` | — |
| `postcss/lib/container` | `ContainerWithChildren` | — |
| `postcss/lib/container` | `ValueOptions` | — |
| `postcss/lib/container` | `ContainerProps` | — |
| `postcss/lib/container` | `NewChild` | All types that can be passed into container methods to create or add a new child node. |
| `postcss/lib/css-syntax-error` | `RangePosition` | A position that is part of a range. |
| `postcss/lib/declaration` | `DeclarationRaws` | — |
| `postcss/lib/declaration` | `DeclarationProps` | — |

_Showing first 45 of 95 exported types/interfaces._

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
