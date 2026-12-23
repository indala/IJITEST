import PageHeader from "@/components/layout/PageHeader";
import IndexingClient from '@/features/indexing/components/IndexingClient';
import type { Metadata } from 'next';
import { getSettingsData } from '@/actions/settings';

export async function generateMetadata(): Promise<Metadata> {
    const settings = await getSettingsData();
    const shortName = settings['journalShortName'] || 'IJITEST';
    const description = `Explore ${shortName}'s DOI registrations (Crossref, ISSN ROAD), open-access repository deposits (Zenodo, OpenAIRE), and active or in-progress indexing integrations (Semantic Scholar, OpenAlex, Google Scholar).`;

    return {
        title: 'Indexing & Abstracting',
        description,
        alternates: {
            canonical: '/indexing',
        },
        openGraph: {
            title: `Global Indexing - ${shortName}`,
            description,
            url: '/indexing',
            type: 'website',
        }
    };
}

export default async function Indexing() {
    const settings = await getSettingsData();
    return (
        <div className="bg-background min-h-screen">
            <PageHeader
                title="Indexing & Abstracting"
                description="Our roadmap for global discovery and technical metadata integration."
                breadcrumbs={[
                    { name: 'Home', href: '/' },
                    { name: 'Indexing', href: '/indexing' },
                ]}
            />
            <IndexingClient settings={settings} />
        </div>
    );
}
