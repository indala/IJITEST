export type IndexingStage = "registered" | "deposited" | "indexed" | "in_progress";

export interface IndexingPartner {
    id: string;
    name: string;
    shortName: string;
    category: string;
    stage: IndexingStage;
    status: string;
    desc: string;
    link?: string;
    identifier: string;
    showInLogoGrid: boolean;
}

/** Last editorial revision date for the indexing & abstracting directory. */
export const INDEXING_REVISION_DATE = "2026-12-13T00:00:00.000Z";

/**
 * Single authoritative source of truth for journal indexing & abstracting statuses.
 * Consumed by IndexingClient, IndexingLogos, and /indexing page metadata.
 */
export const INDEXING_PARTNERS_DATA: readonly IndexingPartner[] = [
    {
        id: "crossref",
        name: "Crossref (Official Member)",
        shortName: "Crossref",
        category: "Digital Object Identifier (DOI)",
        stage: "registered",
        status: "Active Registration",
        desc: "Official Crossref member prefix allocating persistent DOIs and depositing bibliographic metadata for peer-reviewed research publications.",
        link: "https://search.crossref.org/search/works?q=ijitest&from_ui=yes",
        identifier: "DOI Prefix: 10.68139",
        showInLogoGrid: true,
    },
    {
        id: "issn",
        name: "ISSN International Centre (ROAD)",
        shortName: "ISSN International Centre",
        category: "Scholarly Serial Directory",
        stage: "registered",
        status: "Registered",
        desc: "Official international standard serial registration recognized by UNESCO for open access scientific resources.",
        link: "https://road.issn.org",
        identifier: "E-ISSN: 3139-6887",
        showInLogoGrid: true,
    },
    {
        id: "semantic-scholar",
        name: "Semantic Scholar (AI2)",
        shortName: "Semantic Scholar",
        category: "AI Research & Citation Graph",
        stage: "indexed",
        status: "Active Indexing",
        desc: "AI-driven scientific literature search engine and citation graph developed by the Allen Institute for AI, indexing published research for global visibility.",
        link: "https://www.semanticscholar.org",
        identifier: "Automated AI Discovery",
        showInLogoGrid: true,
    },
    {
        id: "openaire",
        name: "OpenAIRE EXPLORE",
        shortName: "OpenAIRE EXPLORE",
        category: "European Scholarly Hub",
        stage: "indexed",
        status: "Indexed & Disclosed",
        desc: "European open-access research infrastructure connecting publication metadata and scholarly outputs globally.",
        link: "https://explore.openaire.eu/search/result?pid=10.5281%2Fzenodo.22016453",
        identifier: "OpenAIRE Verified",
        showInLogoGrid: true,
    },
    {
        id: "zenodo",
        name: "Zenodo (CERN / OpenAIRE)",
        shortName: "Zenodo (CERN)",
        category: "Open Science Repository",
        stage: "deposited",
        status: "Deposited & Persistent",
        desc: "Global open science repository hosted by CERN providing permanent digital object identifiers (DOIs) and preservation.",
        link: "https://zenodo.org/communities/ijitest/records?q=&l=list&p=1&s=10&sort=newest",
        identifier: "Community Archive",
        showInLogoGrid: true,
    },
    {
        id: "citeseerx",
        name: "CiteSeerX",
        shortName: "CiteSeerX",
        category: "Computer & Information Science",
        stage: "deposited",
        status: "Metadata Disclosed",
        desc: "Digital library and search engine for scientific and academic literature in computer and information science.",
        identifier: "OAI-PMH Harvesting",
        showInLogoGrid: true,
    },
    {
        id: "openalex",
        name: "OpenAlex",
        shortName: "OpenAlex",
        category: "Global Research Graph",
        stage: "in_progress",
        status: "Indexing Integration",
        desc: "Next-generation, fully open global index of scholarly publications, authors, institutions, and citation networks.",
        link: "https://openalex.org/sources/S7407121890",
        identifier: "Source ID: S7407121890 (In Progress)",
        showInLogoGrid: true,
    },
    {
        id: "citefactor",
        name: "CiteFactor",
        shortName: "CiteFactor",
        category: "Academic Journal Indexing",
        stage: "in_progress",
        status: "Under Evaluation",
        desc: "Indexing service providing access to quality scholarly publications to expand international citations.",
        link: "https://www.citefactor.org",
        identifier: "Application Submitted",
        showInLogoGrid: true,
    },
    {
        id: "sjifactor",
        name: "SJIFactor",
        shortName: "SJIFactor",
        category: "Scientific Journal Impact Factor",
        stage: "in_progress",
        status: "Under Evaluation (2026)",
        desc: "Comprehensive evaluation database assessing editorial quality, citations, and scholarly standing with an official journal passport.",
        link: "https://sjifactor.com/passport.php?id=25877",
        identifier: "SJIF ID: 25877",
        showInLogoGrid: false,
    },
    {
        id: "google-scholar",
        name: "Google Scholar",
        shortName: "Google Scholar",
        category: "Citation & Discovery",
        stage: "in_progress",
        status: "Automated Metadata",
        desc: "Scholarly search engine discovering peer-reviewed papers via embedded Highwire Press citation metadata and full-text PDF links.",
        link: "https://scholar.google.com/scholar?hl=en&scisbd=1&as_sdt=0%2C5&q=site%3Aijitest.org",
        identifier: "Automated Discovery",
        showInLogoGrid: true,
    },
] as const;
