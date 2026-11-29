import test from 'node:test';
import assert from 'node:assert/strict';
import { generateIciXml } from './ici-generator';
import type { PublishedPaperUI } from '@/db/types';

function makePaper(overrides: Partial<PublishedPaperUI> = {}): PublishedPaperUI {
    return {
        id: 1,
        paperId: 'IJITEST-2026-001',
        title: 'Quantum & AI Systems',
        abstract: 'A detailed study on quantum and AI integration for next-generation networks.',
        keywords: 'Quantum, AI, 6G',
        authorName: 'Jane Doe',
        authorEmail: 'jane@example.edu',
        affiliation: 'Department of CSE, Vignan Institute',
        status: 'published',
        pdfUrl: '/api/files/published/IJITEST-2026-001-published.pdf',
        doi: '10.68139/ijitest.j2a6c1k1',
        startPage: 1,
        endPage: 7,
        volumeNumber: 1,
        issueNumber: 1,
        publicationYear: 2026,
        submittedAt: new Date('2026-07-10T00:00:00Z'),
        acceptedAt: new Date('2026-07-28T00:00:00Z'),
        publishedAt: new Date('2026-08-11T00:00:00Z'),
        updatedAt: new Date('2026-08-11T00:00:00Z'),
        issueDatePublished: new Date('2026-08-11T00:00:00Z'),
        coAuthors: [
            {
                id: 1,
                submissionId: 1,
                name: 'Jane Doe',
                email: 'jane@example.edu',
                phone: null,
                designation: null,
                institution: 'Department of CSE, Vignan Institute',
                orcidId: '0000-0001-2345-6789',
                creditRoles: null,
                isCorresponding: true,
                orderIndex: 0,
            },
            {
                id: 2,
                submissionId: 1,
                name: 'John Smith',
                email: 'invalid-email',
                phone: null,
                designation: null,
                institution: 'Department of ECE',
                orcidId: 'not-an-orcid',
                creditRoles: null,
                isCorresponding: false,
                orderIndex: 1,
            },
        ],
        ...overrides,
    } as PublishedPaperUI;
}

test('generateIciXml throws when no papers are provided', () => {
    assert.throws(
        () => generateIciXml({ settings: {}, papers: [] }),
        /No papers provided/
    );
});

test('generateIciXml emits XSD-compliant ici-import structure with authors and metadata', () => {
    const xml = generateIciXml({
        settings: {
            issnNumber: '3139-6887',
            journalWebsite: 'https://ijitest.org',
        },
        papers: [makePaper()],
        issue: {
            volumeNumber: 1,
            issueNumber: 1,
            year: 2026,
            monthRange: 'Jan - Mar',
            datePublished: new Date('2026-08-11T00:00:00Z'),
        },
    });

    assert.match(xml, /<ici-import>/);
    assert.match(xml, /<journal issn="3139-6887"\/>/);
    assert.match(xml, /<issue number="1" volume="1" year="2026" publicationDate="2026-08-11" coverDate="Jan - Mar 2026" numberOfArticles="1">/);
    assert.match(xml, /<article externalId="IJITEST-2026-001">/);
    assert.match(xml, /<type>ORIGINAL_ARTICLE<\/type>/);
    assert.match(xml, /<title>Quantum &amp; AI Systems<\/title>/);
    assert.match(xml, /<pdfFileUrl>https:\/\/ijitest\.org\/api\/files\/published\/IJITEST-2026-001-published\.pdf<\/pdfFileUrl>/);
    assert.match(xml, /<articleUrl>https:\/\/ijitest\.org\/archives\/volume1\/issue1\/IJITEST-2026-001<\/articleUrl>/);
    assert.match(xml, /<receivedDate>2026-07-10<\/receivedDate>/);
    assert.match(xml, /<acceptedDate>2026-07-28<\/acceptedDate>/);
    assert.match(xml, /<publicationDate>2026-08-11<\/publicationDate>/);
    assert.match(xml, /<doi>10\.68139\/ijitest\.j2a6c1k1<\/doi>/);
    assert.match(xml, /<license type="CC BY" openAccess="true"\/>/);
    assert.match(xml, /<role>LEAD_AUTHOR<\/role>/);
    assert.match(xml, /<role>AUTHOR<\/role>/);
    assert.match(xml, /<ORCID>0000-0001-2345-6789<\/ORCID>/);
    // Invalid email and invalid ORCID should be omitted to satisfy XSD regex
    assert.doesNotMatch(xml, /invalid-email/);
    assert.doesNotMatch(xml, /not-an-orcid/);
});
