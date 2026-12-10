import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { ReactNode } from "react";

type XmlNode = Record<string, unknown>;
type XmlAttributes = Record<string, string>;

const parser = new XMLParser({
    preserveOrder: true,
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    textNodeName: "#text",
    removeNSPrefix: false,
    processEntities: true,
    trimValues: false,
});

function asRecord(value: unknown): XmlNode {
    return value && typeof value === "object" && !Array.isArray(value)
        ? value as XmlNode
        : {};
}

function asNodes(value: unknown): XmlNode[] {
    return Array.isArray(value) ? value.map(asRecord) : [];
}

function findChild(nodes: XmlNode[], name: string): XmlNode[] {
    for (const node of nodes) {
        if (Object.prototype.hasOwnProperty.call(node, name)) {
            return asNodes(node[name]);
        }
    }
    return [];
}

function findAttributes(nodes: XmlNode[], name: string): XmlAttributes {
    for (const node of nodes) {
        if (Object.prototype.hasOwnProperty.call(node, name)) {
            return asRecord(node[":@"]) as XmlAttributes;
        }
    }
    return {};
}

function plainText(value: unknown): string {
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (Array.isArray(value)) {
        return value.map((entry) => {
            const node = asRecord(entry);
            if (typeof node["#text"] === "string") return node["#text"];
            const element = Object.entries(node).find(([key]) => key !== ":@");
            return element ? plainText(element[1]) : "";
        }).join("");
    }
    const node = asRecord(value);
    return typeof node["#text"] === "string" ? node["#text"] : "";
}

function safeHref(value: unknown): string | null {
    const href = plainText(value).trim();
    if (!href || href.includes("\\") || href.split("/").includes("..")) return null;
    if (/^https?:\/\//i.test(href) || href.startsWith("/") || /^[a-zA-Z0-9._-]+\//.test(href)) {
        return href;
    }
    return null;
}

function renderChildren(nodes: XmlNode[], keyPrefix: string): ReactNode {
    const children: ReactNode[] = [];
    nodes.forEach((node, index) => {
        if (typeof node["#text"] === "string") {
            children.push(node["#text"]);
            return;
        }
        const entry = Object.entries(node).find(([name]) => name !== ":@");
        if (!entry) return;
        const [name, value] = entry;
        children.push(renderElement(name, asNodes(value), asRecord(node[":@"]) as XmlAttributes, `${keyPrefix}-${name}-${index}`));
    });
    return <>{children}</>;
}

function renderElement(
    name: string,
    childNodes: XmlNode[],
    attributes: XmlAttributes,
    key: string,
): ReactNode {
    const children = renderChildren(childNodes, key);
    switch (name) {
        case "body":
            return <div key={key} className="jats-body space-y-6">{children}</div>;
        case "sec":
            return <section key={key} className="jats-section space-y-3">{children}</section>;
        case "title":
            return <h2 key={key} className="text-xl sm:text-2xl font-bold text-foreground mt-7 mb-3">{children}</h2>;
        case "p":
            return <p key={key} className="leading-8 text-foreground/90 text-justify my-3">{children}</p>;
        case "list": {
            const ordered = attributes["@_list-type"] === "order";
            return ordered
                ? <ol key={key} className="list-decimal pl-7 space-y-2 my-4">{children}</ol>
                : <ul key={key} className="list-disc pl-7 space-y-2 my-4">{children}</ul>;
        }
        case "list-item":
            return <li key={key} className="pl-1 leading-7">{children}</li>;
        case "disp-quote":
            return <blockquote key={key} className="border-l-4 border-primary/30 pl-5 py-1 my-5 italic text-muted-foreground">{children}</blockquote>;
        case "boxed-text":
            return <aside key={key} className="rounded-xl border border-border bg-muted/30 p-4 my-5">{children}</aside>;
        case "disp-formula":
            return <div key={key} className="overflow-x-auto rounded-lg bg-muted/30 px-4 py-3 my-5 text-center">{children}</div>;
        case "tex-math":
            return <code key={key} className="font-mono whitespace-pre-wrap">{children}</code>;
        case "fig": {
            const graphicAttributes = findAttributes(childNodes, "graphic");
            const src = safeHref(graphicAttributes["@_xlink:href"] ?? graphicAttributes["@_href"]);
            const alt = plainText(findChild(childNodes, "alt-text")) || "Article figure";
            const caption = findChild(childNodes, "caption");
            const label = findChild(childNodes, "label");
            return (
                <figure key={key} className="my-7 space-y-3">
                    {label.length > 0 && <p className="text-sm font-semibold">{renderElement("label", label, {}, `${key}-label`)}</p>}
                    {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={alt} loading="lazy" className="max-w-full h-auto mx-auto rounded-lg" />
                    )}
                    {caption.length > 0 && <figcaption className="text-sm text-muted-foreground text-center">{renderElement("caption", caption, {}, `${key}-caption`)}</figcaption>}
                    {!src && <p className="text-sm text-muted-foreground">Figure file is unavailable.</p>}
                </figure>
            );
        }
        case "table-wrap": {
            const label = findChild(childNodes, "label");
            const caption = findChild(childNodes, "caption");
            const table = findChild(childNodes, "table");
            return (
                <figure key={key} className="my-7 space-y-3">
                    {label.length > 0 && <p className="font-semibold text-sm">{renderElement("label", label, {}, `${key}-label`)}</p>}
                    {caption.length > 0 && <figcaption className="text-sm text-muted-foreground">{renderElement("caption", caption, {}, `${key}-caption`)}</figcaption>}
                    <div className="overflow-x-auto rounded-lg border border-border">
                        {table.length > 0 && renderElement("table", table, {}, `${key}-table`)}
                    </div>
                </figure>
            );
        }
        case "table":
            return <table key={key} className="w-full border-collapse text-sm">{children}</table>;
        case "thead":
            return <thead key={key} className="bg-muted/60">{children}</thead>;
        case "tbody":
            return <tbody key={key}>{children}</tbody>;
        case "tr":
            return <tr key={key} className="border-b border-border last:border-0">{children}</tr>;
        case "th":
            return <th key={key} scope="col" className="px-3 py-2 text-left font-semibold border-b border-border">{children}</th>;
        case "td":
            return <td key={key} className="px-3 py-2 align-top">{children}</td>;
        case "bold":
            return <strong key={key}>{children}</strong>;
        case "italic":
            return <em key={key}>{children}</em>;
        case "underline":
            return <u key={key}>{children}</u>;
        case "ext-link": {
            const href = safeHref(attributes["@_xlink:href"] ?? attributes["@_href"]);
            return href
                ? <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{children}</a>
                : <span key={key}>{children}</span>;
        }
        case "graphic":
            return null;
        case "alt-text":
            return <span key={key} className="sr-only">{children}</span>;
        case "supplementary-material": {
            const href = safeHref(attributes["@_xlink:href"] ?? attributes["@_href"]);
            const label = plainText(findChild(childNodes, "label")) || "Supplementary material";
            const caption = plainText(findChild(childNodes, "caption"));
            return href
                ? <p key={key} className="my-3"><a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{label}</a>{caption && <span className="ml-2 text-muted-foreground">{caption}</span>}</p>
                : null;
        }
        case "ref-list": {
            const references = childNodes.filter((node) =>
                Object.prototype.hasOwnProperty.call(node, "ref"),
            );
            return (
                <section key={key} id="references" className="pt-8 mt-10 border-t border-border">
                    <h2 className="text-xl font-bold mb-4">References</h2>
                    <ol className="list-decimal pl-7 space-y-3 text-sm leading-7">
                        {references.map((reference, index) => renderElement(
                            "ref",
                            asNodes(reference["ref"]),
                            asRecord(reference[":@"]) as XmlAttributes,
                            `${key}-ref-${index}`,
                        ))}
                    </ol>
                </section>
            );
        }
        case "ref": {
            const mixedCitation = findChild(childNodes, "mixed-citation");
            const elementCitation = findChild(childNodes, "element-citation");
            const citation = mixedCitation.length > 0 ? mixedCitation : elementCitation;
            return (
                <li key={key} className="pl-2 text-foreground/85">
                    {citation.length > 0 && renderChildren(citation, `${key}-citation`)}
                </li>
            );
        }
        case "mixed-citation":
        case "element-citation":
            return <span key={key}>{children}</span>;
        case "pub-id":
            return <span key={key} className="text-muted-foreground">{children}</span>;
        case "article-title":
            return <em key={key}>{children}</em>;
        case "source":
            return <em key={key}>{children}</em>;
        case "string-name":
        case "person-group":
        case "name":
        case "given-names":
        case "surname":
        case "year":
        case "volume":
        case "issue":
        case "fpage":
        case "lpage":
            return <span key={key}>{children}</span>;
        case "kwd-group":
            return <section key={key} className="flex flex-wrap items-center gap-2 my-5"><span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Keywords</span>{children}</section>;
        case "kwd":
            return <span key={key} className="rounded-full bg-muted px-3 py-1 text-xs">{children}</span>;
        case "label":
            return <span key={key} className="font-semibold mr-2">{children}</span>;
        case "caption":
            return <>{children}</>;
        case "abstract":
            return <section key={key} className="rounded-2xl border border-border bg-card p-5 sm:p-7 mb-8"><h2 className="text-xl font-bold mb-3">Abstract</h2>{children}</section>;
        case "ack":
            return <section key={key} className="my-6 rounded-xl bg-muted/30 p-4"><h2 className="font-bold mb-2">Acknowledgements</h2>{children}</section>;
        default:
            return <span key={key}>{children}</span>;
    }
}

export function JatsArticleContent({ xml }: { xml: string }) {
    const validation = XMLValidator.validate(xml);
    if (validation !== true) {
        throw new Error("The approved JATS artifact is not well-formed XML.");
    }

    const parsed = asNodes(parser.parse(xml));
    const article = findChild(parsed, "article");
    const front = findChild(article, "front");
    const articleMeta = findChild(front, "article-meta");
    const abstract = findChild(articleMeta, "abstract");
    const keywords = findChild(articleMeta, "kwd-group");
    const body = findChild(article, "body");
    const back = findChild(article, "back");

    return (
        <div className="space-y-8">
            {abstract.length > 0 && renderElement("abstract", abstract, {}, "jats-abstract")}
            {keywords.length > 0 && renderElement("kwd-group", keywords, {}, "jats-keywords")}
            {body.length > 0 && renderElement("body", body, {}, "jats-body")}
            {back.length > 0 && renderChildren(back, "jats-back")}
        </div>
    );
}
