import type {
    ProductionAsset,
    ProductionReferenceSnapshot,
    ProductionSection,
} from "@/db/types";
import { tryGetArticleCanonicalUrl } from "@/lib/article-url";
import type {
    ProductionSectionBlock,
    ProductionSectionContent,
    ProductionTableData,
} from "@/db/schema";
import type { JournalSettings } from "@/db/settings-defaults";

type JsonRecord = Record<string, unknown>;

export interface ProductionJatsInput {
    metadataSnapshot: JsonRecord;
    references: ProductionReferenceSnapshot[];
    settings: JournalSettings;
    schemaVersion: string;
}

type SnapshotAsset = ProductionAsset & {
    sourceFile: {
        fileUrl: string;
        originalName: string;
        contentSha256: string | null;
    } | null;
};

type SnapshotAuthor = {
    id: number;
    name: string;
    email: string;
    institution: string | null;
    orcidId: string | null;
    isCorresponding: boolean;
    orderIndex: number;
};

function text(value: unknown): string {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

function escapeXml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function element(name: string, value: unknown, attributes = ""): string {
    const content = text(value);
    return content ? `<${name}${attributes}>${escapeXml(content)}</${name}>` : "";
}

function paragraphs(value: unknown): string {
    const content = text(value);
    if (!content) return "";
    return content
        .split(/\r?\n\s*\r?\n/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => `<p>${escapeXml(part.replace(/\r?\n/g, " "))}</p>`)
        .join("");
}

function normalizedLanguage(value: unknown): string {
    const normalized = text(value).toLowerCase().replace(/_/g, "-");
    const known: Record<string, string> = {
        english: "en",
        telugu: "te",
        hindi: "hi",
        tamil: "ta",
        kannada: "kn",
        malayalam: "ml",
        marathi: "mr",
        bengali: "bn",
        spanish: "es",
        french: "fr",
        german: "de",
    };
    if (known[normalized]) return known[normalized];
    if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(normalized)) return normalized;
    throw new Error("Production language must be a recognized language name or BCP 47 language tag.");
}

function normalizedArticleType(value: unknown): string {
    const normalized = text(value).toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
    const map: Record<string, string> = {
        "original-research": "research-article",
        "original-article": "research-article",
        "research": "research-article",
        "research-article": "research-article",
        "review": "review-article",
        "review-article": "review-article",
        "case-report": "case-report",
        "editorial": "editorial",
        "letter": "letter",
        "correction": "correction",
    };
    return map[normalized] ?? "research-article";
}

function normalizedIssn(value: unknown): string {
    const digits = text(value).replace(/[^0-9X]/gi, "").toUpperCase();
    return digits.length === 8 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : "";
}

function dateXml(value: unknown): string {
    const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "";
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    return `<pub-date date-type="pub" publication-format="electronic"><day>${day}</day><month>${month}</month><year>${year}</year></pub-date>`;
}

function renderBlock(block: ProductionSectionBlock): string {
    const value = text(block.text);
    switch (block.type) {
        case "paragraph":
            return paragraphs(value);
        case "list": {
            const items = (block.items ?? []).map((item) => text(item)).filter(Boolean);
            if (items.length === 0) return "";
            const listType = block.ordered ? "order" : "bullet";
            return `<list list-type="${listType}">${items.map((item) => `<list-item><p>${escapeXml(item)}</p></list-item>`).join("")}</list>`;
        }
        case "quote":
            return value ? `<disp-quote>${paragraphs(value)}</disp-quote>` : "";
        case "equation":
            return value ? `<disp-formula><tex-math>${escapeXml(value)}</tex-math></disp-formula>` : "";
        case "callout": {
            if (!value) return "";
            const label = text(block.label);
            return `<boxed-text>${label ? `<caption><title>${escapeXml(label)}</title></caption>` : ""}${paragraphs(value)}</boxed-text>`;
        }
        default:
            return "";
    }
}

function buildSectionTree(sections: ProductionSection[]): string {
    const byParent = new Map<number | null, ProductionSection[]>();
    const ids = new Set(sections.map((section) => section.id));
    for (const section of sections) {
        if (section.parentSectionId !== null && !ids.has(section.parentSectionId)) {
            throw new Error(`Production section ${section.id} has a parent outside this snapshot.`);
        }
        const siblings = byParent.get(section.parentSectionId) ?? [];
        siblings.push(section);
        byParent.set(section.parentSectionId, siblings);
    }
    for (const siblings of byParent.values()) {
        siblings.sort((a, b) => a.sectionOrder - b.sectionOrder || a.id - b.id);
    }

    const visited = new Set<number>();
    const renderChildren = (parentId: number | null): string => (byParent.get(parentId) ?? []).map((section) => {
        if (visited.has(section.id)) throw new Error("Production section hierarchy contains a cycle.");
        visited.add(section.id);
        if (!text(section.title)) throw new Error(`Production section ${section.id} is missing its title.`);
        const content = section.structuredContent as ProductionSectionContent;
        if (!content || content.version !== 1 || !Array.isArray(content.blocks)) {
            throw new Error(`Production section ${section.id} has unsupported structured content.`);
        }
        const blocks = content.blocks.map((block) => renderBlock(block)).join("");
        const children = renderChildren(section.id);
        return `<sec id="sec-${section.id}">${element("title", section.title)}${blocks}${children}</sec>`;
    }).join("");

    const xml = renderChildren(null);
    if (visited.size !== sections.length) {
        throw new Error("Production section hierarchy contains orphaned or cyclic sections.");
    }
    if (!xml) throw new Error("Add at least one structured article section before generating JATS.");
    return xml;
}

function renderAuthors(value: unknown): { contribs: string; affiliations: string; corresponding: string } {
    const authors = Array.isArray(value) ? value as SnapshotAuthor[] : [];
    const ordered = [...authors].sort((a, b) => a.orderIndex - b.orderIndex || a.id - b.id);
    if (ordered.length === 0 || ordered.some((author) => !text(author.name))) {
        throw new Error("The immutable production snapshot must contain every author with a display name.");
    }
    const affiliationIds = new Map<string, string>();
    for (const author of ordered) {
        const institution = text(author.institution);
        if (institution && !affiliationIds.has(institution)) {
            affiliationIds.set(institution, `aff-${affiliationIds.size + 1}`);
        }
    }

    const contribs = ordered.map((author) => {
        const name = text(author.name);
        if (!name) return "";
        const affiliation = text(author.institution);
        const affXref = affiliation ? `<xref ref-type="aff" rid="${affiliationIds.get(affiliation)}"/>` : "";
        const orcid = text(author.orcidId).replace(/^https?:\/\/orcid\.org\//i, "");
        const contribId = /^\d{4}-\d{4}-\d{4}-[\dX]{4}$/i.test(orcid)
            ? element("contrib-id", `https://orcid.org/${orcid}`, ' contrib-id-type="orcid"')
            : "";
        return `<contrib contrib-type="author"${author.isCorresponding ? ' corresp="yes"' : ""}>${contribId}<string-name>${escapeXml(name)}</string-name>${affXref}</contrib>`;
    }).join("");

    const affiliations = [...affiliationIds.entries()].map(([institution, id]) =>
        `<aff id="${id}"><institution>${escapeXml(institution)}</institution></aff>`,
    ).join("");

    const correspondingAuthor = ordered.find((author) => author.isCorresponding);
    const correspondingEmail = text(correspondingAuthor?.email);
    const corresponding = correspondingAuthor && correspondingEmail
        ? `<author-notes><corresp id="cor1">Corresponding author: <email>${escapeXml(correspondingEmail)}</email></corresp></author-notes>`
        : "";

    return { contribs: contribs ? `<contrib-group>${contribs}</contrib-group>` : "", affiliations, corresponding };
}

function renderTable(data: ProductionTableData): string {
    const headers = data.headers.map((header) => text(header));
    if (headers.length === 0 || data.rows.some((row) => row.length !== headers.length)) {
        throw new Error("A production table must have headers and rows with matching column counts.");
    }
    const thead = `<thead><tr>${headers.map((header) => `<th>${escapeXml(header)}</th>`).join("")}</tr></thead>`;
    const tbody = data.rows.length
        ? `<tbody>${data.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeXml(text(cell))}</td>`).join("")}</tr>`).join("")}</tbody>`
        : "";
    return `<table>${thead}${tbody}</table>`;
}

function renderAssets(value: unknown): { body: string; supplementary: string } {
    const assets = Array.isArray(value) ? value as SnapshotAsset[] : [];
    const ordered = [...assets].sort((a, b) => a.assetOrder - b.assetOrder || a.id - b.id);
    const body: string[] = [];
    const supplementary: string[] = [];

    for (const asset of ordered) {
        const label = text(asset.label) || (asset.assetType === "table" ? `Table ${asset.assetOrder}` : `Figure ${asset.assetOrder}`);
        const caption = paragraphs(asset.caption);
        if (asset.assetType === "table") {
            if (!asset.tableData) throw new Error(`Table asset ${asset.id} is missing structured table data.`);
            body.push(`<table-wrap id="table-${asset.id}"><label>${escapeXml(label)}</label>${caption ? `<caption>${caption}</caption>` : ""}${renderTable(asset.tableData)}</table-wrap>`);
            continue;
        }

        const href = text(asset.generatedFilePath) || text(asset.sourceFile?.fileUrl);
        if (!href) throw new Error(`Asset ${asset.id} is missing its source file path.`);
        const safeHref = escapeXml(href);
        if (asset.assetType === "supplementary") {
            supplementary.push(`<supplementary-material id="supp-${asset.id}" xlink:href="${safeHref}"><label>${escapeXml(label)}</label>${caption ? `<caption>${caption}</caption>` : ""}</supplementary-material>`);
        } else {
            const alt = escapeXml(text(asset.accessibilityDescription) || label);
            body.push(`<fig id="fig-${asset.id}"><label>${escapeXml(label)}</label>${caption ? `<caption>${caption}</caption>` : ""}<alt-text>${alt}</alt-text><graphic xlink:href="${safeHref}"/></fig>`);
        }
    }
    return { body: body.join(""), supplementary: supplementary.join("") };
}

function renderReferences(references: ProductionReferenceSnapshot[]): string {
    if (references.length === 0) return "";
    const rows = [...references].sort((a, b) => a.referenceOrder - b.referenceOrder || a.id - b.id);
    return `<ref-list><title>References</title>${rows.map((reference) => {
        const citation = text(reference.rawText);
        if (!citation) throw new Error(`Reference snapshot ${reference.id} has empty raw citation text.`);
        const authors = Array.isArray(reference.authors) ? reference.authors as Array<{
            fullName?: string;
            firstName?: string | null;
            middleName?: string | null;
            lastName?: string | null;
        }> : [];
        const personGroup = authors.length
            ? `<person-group person-group-type="author">${authors.map((author) => {
                const firstNames = [text(author.firstName), text(author.middleName)].filter(Boolean).join(" ");
                const lastName = text(author.lastName);
                if (lastName) return `<name><surname>${escapeXml(lastName)}</surname>${element("given-names", firstNames)}</name>`;
                return element("string-name", text(author.fullName));
            }).join("")}</person-group>`
            : "";
        const title = element("article-title", reference.title);
        const source = element("source", reference.journalOrConference || reference.publisher);
        const year = element("year", reference.year);
        const volume = element("volume", reference.volume);
        const issue = element("issue", reference.issue);
        const pageParts = text(reference.pages).split(/[-–—]/).map((part) => part.trim()).filter(Boolean);
        const firstPage = element("fpage", pageParts[0]);
        const lastPage = pageParts.length > 1 ? element("lpage", pageParts[pageParts.length - 1]) : "";
        const doi = element("pub-id", reference.normalizedDoi || reference.doi, ' pub-id-type="doi"');
        const isbn = element("pub-id", reference.isbn, ' pub-id-type="isbn"');
        const url = text(reference.url);
        const link = url ? `<ext-link ext-link-type="uri" xlink:href="${escapeXml(url)}">${escapeXml(url)}</ext-link>` : "";
        const structured = personGroup || title || source || year || doi || isbn || link;
        const publicationType = reference.journalOrConference
            ? "journal"
            : reference.publisher
                ? "book"
                : url
                    ? "web"
                    : "other";
        const citationXml = structured
            ? `<mixed-citation publication-type="${publicationType}">${escapeXml(citation)} ${personGroup}${title}${source}${year}${volume}${issue}${firstPage}${lastPage}${doi}${isbn}${link}</mixed-citation>`
            : `<mixed-citation>${escapeXml(citation)}</mixed-citation>`;
        return `<ref id="ref-${reference.referenceOrder}"><label>${reference.referenceOrder}</label>${citationXml}</ref>`;
    }).join("")}</ref-list>`;
}

export function generateProductionJatsXml(input: ProductionJatsInput): string {
    const metadata = input.metadataSnapshot;
    const title = text(metadata["title"]);
    const paperId = text(metadata["paperId"]);
    if (!title) throw new Error("Production metadata snapshot is missing the article title.");
    if (!paperId) throw new Error("Production metadata snapshot is missing the public paper ID.");

    const publication = (metadata["publicationSummary"] && typeof metadata["publicationSummary"] === "object")
        ? metadata["publicationSummary"] as JsonRecord
        : {};
    const authors = renderAuthors(metadata["authors"]);
    const sections = Array.isArray(metadata["sections"]) ? metadata["sections"] as ProductionSection[] : [];
    const assets = renderAssets(metadata["assets"]);
    const bodySections = buildSectionTree(sections);
    const bodyDeclarations = [
        ["funding", "Funding", metadata["fundingInformation"]],
        ["ethics-statement", "Ethics Statement", metadata["ethicsStatement"]],
        ["conflict-of-interest", "Conflict of Interest", metadata["conflictOfInterest"]],
        ["data-availability", "Data Availability", metadata["dataAvailability"]],
    ].map(([type, label, value]) => text(value)
        ? `<sec sec-type="${type}"><title>${label}</title>${paragraphs(value)}</sec>`
        : "").join("");

    const doi = text(publication["doi"]);
    const doiArticleId = doi ? element("article-id", doi, ' pub-id-type="doi"') : "";
    const publicationDate = publication["issueDatePublished"]
        ?? (publication["issueStatus"] === "published" ? publication["publishedAt"] : null);
    const issueDate = dateXml(publicationDate);
    const volume = element("volume", publication["volumeNumber"]);
    const issue = element("issue", publication["issueNumber"]);
    const firstPage = element("fpage", publication["startPage"]);
    const lastPage = element("lpage", publication["endPage"]);
    const issn = normalizedIssn(input.settings.issnNumber);
    const issnElement = issn ? element("issn", issn, ' pub-type="epub"') : "";
    const journalName = text(input.settings.journalName) || "International Journal of Innovative Trends in Engineering Science and Technology";
    const journalId = text(input.settings.journalShortName) || "IJITEST";
    const publisherName = text(input.settings.publisherName) || "Felix Academic Publications";
    const licenseUrl = text(publication["licenseUrl"]) || text(input.settings.licenseUrl);
    const licenseName = text(input.settings.licenseName) || "Creative Commons Attribution 4.0 International";
    const copyrightHolder = text(publication["copyrightHolder"]) || publisherName;
    const copyrightYear = text(publication["copyrightYear"]) || text(publication["issueYear"]);
    const permissions = licenseUrl
        ? `<permissions>${copyrightYear ? element("copyright-year", copyrightYear) : ""}${copyrightHolder ? element("copyright-holder", copyrightHolder) : ""}<license license-type="open-access" xlink:href="${escapeXml(licenseUrl)}"><license-p>${escapeXml(licenseName)}</license-p></license></permissions>`
        : "";

    const keywords = text(metadata["keywords"]).split(/[,;]/).map((keyword) => keyword.trim()).filter(Boolean);
    const keywordGroup = keywords.length
        ? `<kwd-group>${keywords.map((keyword) => element("kwd", keyword)).join("")}</kwd-group>`
        : "";
    const abstract = paragraphs(metadata["abstract"]);
    const abstractXml = abstract ? `<abstract>${abstract}</abstract>` : "";
    const website = text(input.settings.journalWebsite);
    const canonicalUrl = website
        ? tryGetArticleCanonicalUrl(website, paperId, publication["volumeNumber"] as number | string | undefined, publication["issueNumber"] as number | string | undefined)
        : null;
    const selfUri = canonicalUrl
        ? `<self-uri content-type="html" xlink:href="${escapeXml(canonicalUrl)}"/>`
        : "";

    const referenceList = renderReferences(input.references);
    const language = normalizedLanguage(metadata["language"] || input.settings.journalLanguage);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<article dtd-version="${escapeXml(input.schemaVersion || "1.3")}" article-type="${normalizedArticleType(metadata["articleType"])}" xml:lang="${escapeXml(language)}" xmlns:xlink="http://www.w3.org/1999/xlink">
  <front>
    <journal-meta>
      <journal-id journal-id-type="publisher-id">${escapeXml(journalId)}</journal-id>
      <journal-title-group><journal-title>${escapeXml(journalName)}</journal-title></journal-title-group>
      ${issnElement}
      <publisher><publisher-name>${escapeXml(publisherName)}</publisher-name></publisher>
    </journal-meta>
    <article-meta>
      ${element("article-id", paperId, ' pub-id-type="publisher-id"')}
      ${doiArticleId}
      <title-group>${element("article-title", title)}${element("subtitle", metadata["subtitle"])}</title-group>
      ${authors.contribs}
      ${authors.affiliations}
      ${authors.corresponding}
      ${issueDate}
      ${volume}${issue}${firstPage}${lastPage}
      ${permissions}
      ${selfUri}
      ${abstractXml}
      ${keywordGroup}
    </article-meta>
  </front>
  <body>
    ${bodySections}
    ${bodyDeclarations}
    ${assets.body || assets.supplementary ? `<sec sec-type="figures-and-tables"><title>Figures and Tables</title>${assets.body}${assets.supplementary}</sec>` : ""}
  </body>
  ${referenceList ? `<back>${referenceList}</back>` : ""}
</article>`;
    return xml;
}
