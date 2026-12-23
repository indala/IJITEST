import { stripHtmlTags } from "@/lib/utils";
import type { PublishedPaperUI, Author, ProductionReferenceSnapshot } from "@/db/types";
import { getArticleCanonicalUrl } from "./article-url";

/**
 * Utility to escape XML special characters
 */
export function escapeXml(unsafe: string | null | undefined): string {
    if (!unsafe) return "";
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

/**
 * Split author full name into givenName and surname for CrossRef <person_name>
 */
export function splitAuthorName(fullName: string): { givenName: string; surname: string } {
    const cleaned = (fullName || "").trim();
    if (!cleaned) return { givenName: "", surname: "Unknown" };

    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) {
        return { givenName: "", surname: parts[0] ?? "" };
    }
    const surname = parts[parts.length - 1] ?? "";
    const givenName = parts.slice(0, -1).join(" ");
    return { givenName, surname };
}

interface GenerateCrossRefXmlOptions {
    settings: Record<string, string>;
    papers: PublishedPaperUI[];
    batchId?: string;
    issue?: {
        volumeNumber: number;
        issueNumber: number;
        year: number;
        monthRange?: string | null;
        datePublished?: Date | string | null;
    };
    citationsByPaperId?: Map<string, ProductionReferenceSnapshot[]>;
}

/**
 * Generate standard CrossRef Schema 5.3.1 XML batch for one or more published papers
 */
export function generateCrossRefXml({
    settings,
    papers,
    batchId,
    issue,
    citationsByPaperId,
}: GenerateCrossRefXmlOptions): string {
    const journalTitle = settings['journalName'] || 'International Journal of Innovative Trends in Engineering Science and Technology';
    const journalAbbrev = settings['journalShortName'] || 'IJITEST';
    const issn = (settings['issnNumber'] || '3139-6887').replace(/[^0-9X-]/gi, '');
    const publisher = settings['publisherName'] || 'IJITEST Publication';
    const depositorName = settings['depositorName'] || settings['journalName'] || 'IJITEST Editorial Office';
    const depositorEmail = settings['depositorEmail'] || settings['contactEmail'] || 'editor@ijitest.org';
    const baseUrl = (settings['journalWebsite'] || 'https://ijitest.org').replace(/\/$/, '');

    const now = new Date();
    const timestamp = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const resolvedBatchId = batchId || `${journalAbbrev}_${timestamp}_${papers[0]?.paperId || 'deposit'}`;

    // Filter to only papers that have DOIs
    const validPapers = papers.filter(p => Boolean(p.doi));

    if (validPapers.length === 0) {
        throw new Error("Cannot generate CrossRef XML: None of the selected papers have a DOI assigned.");
    }

    // Determine issue details from either the issue parameter or the first paper
    const volNum = issue?.volumeNumber ?? validPapers[0]?.volumeNumber ?? 1;
    const issNum = issue?.issueNumber ?? validPapers[0]?.issueNumber ?? 1;
    const issueDateValue = issue?.datePublished || validPapers[0]?.issueDatePublished || validPapers[0]?.publishedAt;
    const issueDate = issueDateValue ? new Date(issueDateValue) : null;
    if (!issueDate || Number.isNaN(issueDate.getTime())) {
        throw new Error("Cannot generate CrossRef XML: A valid issue publication date is required.");
    }
    const issueYear = issue?.year ?? issueDate.getFullYear();
    const issueMonth = String(issueDate.getMonth() + 1).padStart(2, '0');

    // Build articles XML
    const articlesXml = validPapers.map((paper) => {
        const canonicalUrl = getArticleCanonicalUrl(
            baseUrl,
            paper.paperId,
            paper.volumeNumber ?? volNum,
            paper.issueNumber ?? issNum,
        );
        const pdfUrl = paper.pdfUrl
            ? (paper.pdfUrl.startsWith('http') ? paper.pdfUrl : `${baseUrl}${paper.pdfUrl}`)
            : '';

        // Authors
        const authors: Array<{ name: string; institution?: string | null; orcid?: string | null }> = [];
        if (Array.isArray(paper.coAuthors) && paper.coAuthors.length > 0) {
            paper.coAuthors.forEach((ca: Author) => {
                authors.push({
                    name: ca.name,
                    institution: ca.institution,
                    orcid: ca.orcidId || null,
                });
            });
        } else {
            authors.push({
                name: paper.authorName,
                institution: paper.affiliation,
                orcid: null,
            });
        }

        const contributorsXml = authors.map((author, index) => {
            const sequence = index === 0 ? 'first' : 'additional';
            const { givenName, surname } = splitAuthorName(author.name);

            const givenNameTag = givenName ? `\n            <given_name>${escapeXml(givenName)}</given_name>` : '';
            const institutionTag = author.institution ? `\n            <affiliations>
              <institution>
                <institution_name>${escapeXml(author.institution)}</institution_name>
              </institution>
            </affiliations>` : '';
            const orcidTag = author.orcid
                ? `\n            <ORCID authenticated="true">https://orcid.org/${escapeXml(author.orcid.replace(/^https?:\/\/orcid\.org\//, ''))}</ORCID>`
                : '';

            return `          <person_name sequence="${sequence}" contributor_role="author">${givenNameTag}
            <surname>${escapeXml(surname)}</surname>${institutionTag}${orcidTag}
          </person_name>`;
        }).join('\n');

        // Abstract
        const cleanAbstract = stripHtmlTags(paper.abstract || '');
        const abstractXml = cleanAbstract
            ? `\n        <jats:abstract xml:lang="en">
          <jats:p>${escapeXml(cleanAbstract)}</jats:p>
        </jats:abstract>`
            : '';

        // Publication date - prioritize paper.publishedAt, then paper.issueDatePublished
        const resolvedPubDate = paper.issueDatePublished || paper.publishedAt;
        const pubDate = resolvedPubDate ? new Date(resolvedPubDate) : null;
        if (!pubDate || Number.isNaN(pubDate.getTime())) {
            throw new Error(`Cannot generate CrossRef XML for ${paper.paperId}: A valid publication date is required.`);
        }
        const pubYear = pubDate.getFullYear();
        const pubMonth = String(pubDate.getMonth() + 1).padStart(2, '0');
        const pubDay = String(pubDate.getDate()).padStart(2, '0');

        // Pages
        const pagesXml = (paper.startPage !== null && paper.startPage !== undefined)
            ? `\n        <pages>
          <first_page>${paper.startPage}</first_page>
          ${paper.endPage !== null && paper.endPage !== undefined ? `\n          <last_page>${paper.endPage}</last_page>` : ''}
        </pages>`
            : '';

        // Crossref's schema identifies Similarity Check as iParadigms.
        const crawlerCollectionXml = pdfUrl
            ? `\n          <collection property="crawler-based">
            <item crawler="iParadigms">
              <resource>${escapeXml(pdfUrl)}</resource>
            </item>
          </collection>`
            : '';

        const licenseUrl = paper.licenseUrl || settings['licenseUrl'] || 'https://creativecommons.org/licenses/by/4.0/';

        const citations = citationsByPaperId?.get(paper.paperId) ?? [];
        const citationListXml = citations.length > 0
            ? `\n        <citation_list>${[...citations]
                .sort((a, b) => a.referenceOrder - b.referenceOrder || a.id - b.id)
                .map((citation) => {
                    const author = Array.isArray(citation.authors)
                        ? citation.authors[0] as { fullName?: string; lastName?: string | null } | undefined
                        : undefined;
                    const authorName = author?.lastName || author?.fullName || "";
                    const doi = citation.normalizedDoi || citation.doi || "";
                    const pages = (citation.pages || "").split(/[-–—]/).map((part) => part.trim()).filter(Boolean);
                    const structuredFields = [
                        citation.issn ? `<issn>${escapeXml(citation.issn)}</issn>` : "",
                        citation.journalOrConference ? `<journal_title>${escapeXml(citation.journalOrConference)}</journal_title>` : "",
                        authorName ? `<author>${escapeXml(authorName)}</author>` : "",
                        citation.volume ? `<volume>${escapeXml(citation.volume)}</volume>` : "",
                        citation.issue ? `<issue>${escapeXml(citation.issue)}</issue>` : "",
                        pages[0] ? `<first_page>${escapeXml(pages[0])}</first_page>` : "",
                        citation.year ? `<cYear>${citation.year}</cYear>` : "",
                        citation.title ? `<article_title>${escapeXml(citation.title)}</article_title>` : "",
                        doi ? `<doi>${escapeXml(doi)}</doi>` : "",
                        citation.isbn ? `<isbn>${escapeXml(citation.isbn)}</isbn>` : "",
                    ].join("");
                    const citationContent = structuredFields
                        || `<unstructured_citation>${escapeXml(citation.rawText)}</unstructured_citation>`;
                    return `<citation key="${escapeXml(`${paper.paperId}-ref-${citation.referenceOrder}`)}">${citationContent}</citation>`;
                }).join("")}</citation_list>`
            : "";

        return `      <journal_article publication_type="full_text">
        <titles>
          <title>${escapeXml(paper.title)}</title>
        </titles>
        <contributors>
${contributorsXml}
        </contributors>${abstractXml}
        <publication_date media_type="online">
          <month>${pubMonth}</month>
          <day>${pubDay}</day>
          <year>${pubYear}</year>
        </publication_date>${pagesXml}
        <ai:program name="AccessIndicators">
          <ai:license_ref applies_to="vor">${escapeXml(licenseUrl)}</ai:license_ref>
        </ai:program>
        <doi_data>
          <doi>${escapeXml(paper.doi)}</doi>
          <resource content_version="vor">${escapeXml(canonicalUrl)}</resource>${crawlerCollectionXml}
        </doi_data>${citationListXml}
      </journal_article>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<doi_batch xmlns="http://www.crossref.org/schema/5.3.1"
           xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
           xmlns:jats="http://www.ncbi.nlm.nih.gov/JATS1"
           xmlns:ai="http://www.crossref.org/AccessIndicators.xsd"
           version="5.3.1"
           xsi:schemaLocation="http://www.crossref.org/schema/5.3.1 https://www.crossref.org/schemas/crossref5.3.1.xsd">
  <head>
    <doi_batch_id>${escapeXml(resolvedBatchId)}</doi_batch_id>
    <timestamp>${timestamp}</timestamp>
    <depositor>
      <depositor_name>${escapeXml(depositorName)}</depositor_name>
      <email_address>${escapeXml(depositorEmail)}</email_address>
    </depositor>
    <registrant>${escapeXml(publisher)}</registrant>
  </head>
  <body>
    <journal>
      <journal_metadata>
        <full_title>${escapeXml(journalTitle)}</full_title>
        <abbrev_title>${escapeXml(journalAbbrev)}</abbrev_title>
        <issn media_type="electronic">${escapeXml(issn)}</issn>
      </journal_metadata>
      <journal_issue>
        <publication_date media_type="online">
          <month>${issueMonth}</month>
          <year>${issueYear}</year>
        </publication_date>
        <journal_volume>
          <volume>${volNum}</volume>
        </journal_volume>
        <issue>${issNum}</issue>
      </journal_issue>
${articlesXml}
    </journal>
  </body>
</doi_batch>
`;
}
