import type { PublishedPaperUI, Author, Issue } from "@/db/types";
import { escapeXml, splitAuthorName } from "@/lib/crossref-generator";

interface GenerateIciXmlOptions {
    settings: Record<string, string>;
    papers: PublishedPaperUI[];
    issue?: (Partial<Pick<Issue, 'volumeNumber' | 'issueNumber' | 'year' | 'monthRange'>> & {
        datePublished?: Date | string | null;
    }) | null;
}

const VALID_DOI_RE = /^10\.\d{4,9}\/.{1,200}$/;
const VALID_EMAIL_RE = /^[^@ ]+@[^. ]+\..+$/;
const VALID_ORCID_RE = /^(https?:\/\/orcid\.org\/)?\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const VALID_URL_RE = /^(https?|ftps?):\/\/.+/i;

/**
 * Format a Date or date-string to YYYY-MM-DD (Index Copernicus dateType)
 */
function formatDateIso(dateVal: Date | string | null | undefined, fallbackYear?: number): string {
    const d = dateVal ? new Date(dateVal) : (fallbackYear ? new Date(Date.UTC(fallbackYear, 0, 1)) : new Date());
    const validDate = isNaN(d.getTime()) ? new Date() : d;
    return validDate.toISOString().split('T')[0] ?? '2026-01-01';
}

function resolvePublicUrl(baseUrl: string, rawPath: string | null | undefined): string | null {
    if (!rawPath) return null;
    const trimmed = rawPath.trim();
    if (!trimmed) return null;
    const full = VALID_URL_RE.test(trimmed)
        ? trimmed
        : `${baseUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    return VALID_URL_RE.test(full) ? full : null;
}

/**
 * Generate Index Copernicus (ICI Journals Master List) XML batch export
 * conforming to journal_import_ic-import.xsd
 */
export function generateIciXml({ settings, papers, issue }: GenerateIciXmlOptions): string {
    if (!papers || papers.length === 0) {
        throw new Error("Cannot generate Index Copernicus XML: No papers provided.");
    }

    const issn = (settings['issnNumber'] || '3139-6887').replace(/[^0-9X-]/gi, '').slice(0, 9);
    const baseUrl = (settings['journalWebsite'] || 'https://ijitest.org').replace(/\/$/, '');

    const firstPaper = papers[0];
    const volNum = issue?.volumeNumber ?? firstPaper?.volumeNumber ?? 1;
    const issNum = issue?.issueNumber ?? firstPaper?.issueNumber ?? 1;
    const year = issue?.year ?? firstPaper?.publicationYear ?? new Date().getUTCFullYear();
    const issuePubDate = formatDateIso(
        issue?.datePublished ?? firstPaper?.issueDatePublished ?? firstPaper?.publishedAt,
        year
    );
    const coverDateAttr = issue?.monthRange
        ? ` coverDate="${escapeXml(`${issue.monthRange} ${year}`.trim().slice(0, 250))}"`
        : '';

    const articlesXml = papers.map((paper) => {
        const paperVol = paper.volumeNumber ?? volNum;
        const paperIss = paper.issueNumber ?? issNum;
        const paperYear = paper.publicationYear ?? year;
        const articleUrl = `${baseUrl}/archives/volume${paperVol}/issue${paperIss}/${paper.paperId}`;
        const pdfUrl = resolvePublicUrl(baseUrl, paper.pdfUrl);

        const pubDateIso = formatDateIso(paper.publishedAt || paper.issueDatePublished || issue?.datePublished, paperYear);
        const receivedDateXml = paper.submittedAt
            ? `\n\t\t\t\t<receivedDate>${formatDateIso(paper.submittedAt, paperYear)}</receivedDate>`
            : '';
        const acceptedDateXml = paper.acceptedAt
            ? `\n\t\t\t\t<acceptedDate>${formatDateIso(paper.acceptedAt, paperYear)}</acceptedDate>`
            : '';

        const abstractText = paper.abstract?.trim();
        const abstractXml = abstractText
            ? `\n\t\t\t\t<abstract>${escapeXml(abstractText)}</abstract>`
            : '';

        const pdfFileUrlXml = pdfUrl
            ? `\n\t\t\t\t<pdfFileUrl>${escapeXml(pdfUrl)}</pdfFileUrl>`
            : '';

        const pageFromXml = (paper.startPage !== null && paper.startPage !== undefined && paper.startPage >= 0)
            ? `\n\t\t\t\t<pageFrom>${paper.startPage}</pageFrom>`
            : '';
        const pageToXml = (paper.endPage !== null && paper.endPage !== undefined && paper.endPage >= 0)
            ? `\n\t\t\t\t<pageTo>${paper.endPage}</pageTo>`
            : '';

        const cleanDoi = paper.doi?.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') ?? '';
        const doiXml = VALID_DOI_RE.test(cleanDoi)
            ? `\n\t\t\t\t<doi>${escapeXml(cleanDoi)}</doi>`
            : '';

        const keywordList = (paper.keywords || '')
            .split(',')
            .map((k) => k.trim().slice(0, 250))
            .filter(Boolean);
        const keywordsXml = keywordList.length > 0
            ? `\n\t\t\t\t<keywords>\n${keywordList.map((k) => `\t\t\t\t\t<keyword>${escapeXml(k)}</keyword>`).join('\n')}\n\t\t\t\t</keywords>`
            : '';

        const rawAuthors: Author[] = (Array.isArray(paper.coAuthors) && paper.coAuthors.length > 0)
            ? paper.coAuthors
            : [{
                id: 0,
                submissionId: paper.id,
                name: paper.authorName,
                email: paper.authorEmail || '',
                phone: null,
                designation: null,
                institution: paper.affiliation,
                orcidId: null,
                creditRoles: null,
                isCorresponding: true,
                orderIndex: 0,
            }];

        const authorsXml = rawAuthors.map((author, idx) => {
            const { givenName, surname } = splitAuthorName(author.name);
            const firstName = (givenName || surname || 'Unknown').slice(0, 250);
            const lastName = (surname || givenName || 'Unknown').slice(0, 250);
            const cleanEmail = author.email?.trim() ?? '';
            const emailXml = VALID_EMAIL_RE.test(cleanEmail)
                ? `\n\t\t\t\t\t<email>${escapeXml(cleanEmail)}</email>`
                : '';
            const affiliationXml = author.institution?.trim()
                ? `\n\t\t\t\t\t<instituteAffiliation>${escapeXml(author.institution.trim().slice(0, 2048))}</instituteAffiliation>`
                : '';
            const role = (author.isCorresponding || idx === 0) ? 'LEAD_AUTHOR' : 'AUTHOR';
            const cleanOrcid = author.orcidId?.trim() ?? '';
            const orcidXml = VALID_ORCID_RE.test(cleanOrcid)
                ? `\n\t\t\t\t\t<ORCID>${escapeXml(cleanOrcid)}</ORCID>`
                : '';

            return `\t\t\t\t<author>
\t\t\t\t\t<name>${escapeXml(firstName)}</name>
\t\t\t\t\t<surname>${escapeXml(lastName)}</surname>${emailXml}
\t\t\t\t\t<order>${idx + 1}</order>${affiliationXml}
\t\t\t\t\t<role>${role}</role>${orcidXml}
\t\t\t\t</author>`;
        }).join('\n');

        return `\t\t<article externalId="${escapeXml(paper.paperId)}">
\t\t\t<type>ORIGINAL_ARTICLE</type>
\t\t\t<languageVersion externalId="${escapeXml(paper.paperId)}" language="en">
\t\t\t\t<title>${escapeXml(paper.title)}</title>${abstractXml}${pdfFileUrlXml}
\t\t\t\t<articleUrl>${escapeXml(articleUrl)}</articleUrl>${receivedDateXml}${acceptedDateXml}
\t\t\t\t<publicationDate>${pubDateIso}</publicationDate>${pageFromXml}${pageToXml}${doiXml}${keywordsXml}
\t\t\t\t<license type="CC BY" openAccess="true"/>
\t\t\t</languageVersion>
\t\t\t<authors>
${authorsXml}
\t\t\t</authors>
\t\t</article>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<ici-import>
\t<journal issn="${escapeXml(issn)}"/>
\t<issue number="${escapeXml(String(issNum))}" volume="${escapeXml(String(volNum))}" year="${year}" publicationDate="${issuePubDate}"${coverDateAttr} numberOfArticles="${papers.length}">
${articlesXml}
\t</issue>
</ici-import>`;
}
