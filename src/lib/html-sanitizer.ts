import sanitizeHtml from "sanitize-html";

const EMAIL_ALLOWED_TAGS = [
    ...sanitizeHtml.defaults.allowedTags,
    "html", "head", "meta", "title", "body",
    "table", "thead", "tbody", "tfoot", "tr", "td", "th",
    "img", "center", "hr", "small", "sup", "sub", "pre", "code",
    "section", "article", "figure", "figcaption",
];

const EMAIL_ALLOWED_STYLE_PROPERTIES = [
    "background-color", "border", "border-color", "border-radius", "border-style",
    "border-width", "box-shadow", "box-sizing", "color", "display", "font-family",
    "font-size", "font-style", "font-weight", "height", "letter-spacing",
    "line-height", "margin", "margin-bottom", "margin-left", "margin-right",
    "margin-top", "max-height", "max-width", "min-width", "overflow", "padding",
    "padding-bottom", "padding-left", "padding-right", "padding-top", "text-align",
    "text-decoration", "text-transform", "vertical-align", "white-space", "width",
    "word-break", "word-spacing", "-webkit-font-smoothing",
];

const EMAIL_STYLE_RULES = Object.fromEntries(
    EMAIL_ALLOWED_STYLE_PROPERTIES.map((property) => [property, [/^(?!.*(?:url|expression|behavior|javascript|vbscript))[#(),.%\w\s-]+$/i]]),
);

export function sanitizeEmailHtml(value: string): string {
    return sanitizeHtml(value, {
        allowedTags: EMAIL_ALLOWED_TAGS,
        allowedAttributes: {
            "*": [
                "class", "style", "align", "valign", "width", "height", "border",
                "cellpadding", "cellspacing", "role", "dir", "lang", "colspan",
                "rowspan", "bgcolor",
            ],
            a: ["href", "name", "target", "rel"],
            img: ["src", "alt", "width", "height", "border"],
            meta: ["charset", "name", "content", "http-equiv"],
        },
        allowedStyles: { "*": EMAIL_STYLE_RULES },
        allowedSchemes: ["http", "https", "mailto"],
        allowedSchemesByTag: {
            a: ["http", "https", "mailto"],
            img: ["http", "https"],
        },
        allowProtocolRelative: false,
    });
}

const ANNOUNCEMENT_ALLOWED_TAGS = [
    "a", "blockquote", "br", "div", "em", "font", "h3", "h4",
    "li", "ol", "p", "span", "strong", "u", "ul",
];

export function sanitizeAnnouncementHtml(value: string): string {
    return sanitizeHtml(value, {
        allowedTags: ANNOUNCEMENT_ALLOWED_TAGS,
        allowedAttributes: {
            a: ["href", "target", "rel"],
            font: ["color"],
            span: ["style"],
        },
        allowedStyles: {
            span: {
                color: [/^#[0-9a-fA-F]{3,8}$/],
            },
        },
        allowedSchemes: ["http", "https", "mailto"],
        allowedSchemesByTag: {
            a: ["http", "https", "mailto"],
        },
        allowProtocolRelative: false,
        transformTags: {
            div: "p",
            font: (_tagName, attribs) => {
                const color = attribs["color"];
                return {
                    tagName: "span",
                    attribs: color && /^#[0-9a-fA-F]{3,8}$/.test(color)
                        ? { style: `color: ${color}` }
                        : {},
                };
            },
        },
    }).trim();
}
