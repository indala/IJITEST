function normalizeBaseUrl(baseUrl: string): string {
    const trimmed = baseUrl.trim().replace(/\/+$/, "");
    if (!trimmed) {
        throw new Error("Base URL is required to build an article canonical URL.");
    }
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function normalizeCoordinate(value: number | string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const str = String(value).trim();
    return str === "" ? null : str;
}

/**
 * Build the permanent archive canonical URL for a published article.
 * Throws if volume or issue coordinates are missing so callers never
 * silently fall back to the legacy /article/{paperId} alias.
 */
export function getArticleCanonicalUrl(
    baseUrl: string,
    paperId: string,
    volumeNumber: number | string | null | undefined,
    issueNumber: number | string | null | undefined,
): string {
    const normalizedId = paperId.trim().toUpperCase();
    if (!normalizedId) {
        throw new Error("Paper ID is required to build an article canonical URL.");
    }

    const vol = normalizeCoordinate(volumeNumber);
    const iss = normalizeCoordinate(issueNumber);
    if (!vol || !iss) {
        throw new Error(`Cannot build canonical archive URL for ${normalizedId}: volume and issue numbers are required.`);
    }

    return `${normalizeBaseUrl(baseUrl)}/archives/volume${vol}/issue${iss}/${normalizedId}`;
}

/**
 * Build the permanent archive canonical URL when publication coordinates are
 * available, returning null for pre-publication records not yet assigned to an issue.
 */
export function tryGetArticleCanonicalUrl(
    baseUrl: string,
    paperId: string,
    volumeNumber: number | string | null | undefined,
    issueNumber: number | string | null | undefined,
): string | null {
    const vol = normalizeCoordinate(volumeNumber);
    const iss = normalizeCoordinate(issueNumber);
    if (!vol || !iss || !paperId.trim() || !baseUrl.trim()) {
        return null;
    }

    return getArticleCanonicalUrl(baseUrl, paperId, vol, iss);
}
