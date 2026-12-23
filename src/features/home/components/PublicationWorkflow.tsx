import { memo } from 'react';
import {
    SearchCheck,
    ShieldCheck,
    FileSignature,
    Globe2,
    Sparkles,
    ArrowRight
} from 'lucide-react';
import Link from 'next/link';

interface EditorialPrinciple {
    title: string;
    description: string;
    icon: typeof SearchCheck;
}

const EDITORIAL_PRINCIPLES: EditorialPrinciple[] = [
    {
        title: "Double-Blind Peer Review",
        description: "Independent evaluation focused on research quality and academic contribution.",
        icon: SearchCheck
    },
    {
        title: "Ethical Editorial Standards",
        description: "Established policies for originality, plagiarism, conflicts of interest, and research integrity.",
        icon: ShieldCheck
    },
    {
        title: "Transparent Editorial Decisions",
        description: "Clear communication and constructive feedback for authors throughout the editorial process.",
        icon: FileSignature
    },
    {
        title: "DOI & Digital Preservation",
        description: "Persistent identification and long-term accessibility of published research.",
        icon: Globe2
    }
];

function PublicationWorkflow() {
    return (
        <section className="bg-card border border-border/70 rounded-2xl p-5 sm:p-7 2xl:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-5">
                <div className="space-y-1.5 max-w-3xl">
                    <div className="flex items-center gap-2">
                        <span className="p-1.5 bg-primary/5 rounded-lg text-primary">
                            <Sparkles className="w-4 h-4 text-secondary" />
                        </span>
                        <span className="text-label text-secondary">Trust, Integrity &amp; Editorial Excellence</span>
                    </div>
                    <h2 className="m-0">
                        A Commitment to Rigorous and Transparent Scholarly Publishing
                    </h2>
                    <p className="text-muted-foreground m-0">
                        Every manuscript submitted to IJITEST is evaluated through an established editorial and peer-review framework. Our policies prioritize research quality, reviewer independence, publication ethics, and transparency at every stage.
                    </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                    <Link
                        href="/peer-review"
                        className="inline-flex items-center gap-1.5 text-body-sm font-bold text-primary hover:text-secondary transition-colors"
                    >
                        <span>Peer Review Policy</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                        href="/policies"
                        className="inline-flex items-center gap-1.5 text-body-sm font-bold text-primary hover:text-secondary transition-colors"
                    >
                        <span>All Policies</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {EDITORIAL_PRINCIPLES.map((principle) => {
                    const Icon = principle.icon;
                    return (
                        <div
                            key={principle.title}
                            className="p-4 sm:p-5 rounded-xl border border-border/60 bg-muted/30 flex flex-col gap-3"
                        >
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-card text-primary border border-border/50">
                                <Icon className="w-4 h-4" />
                            </div>
                            <div className="space-y-1.5">
                                <h3 className="text-body font-bold text-foreground m-0 leading-snug">
                                    {principle.title}
                                </h3>
                                <p className="text-muted-foreground text-caption leading-relaxed m-0">
                                    {principle.description}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <p className="text-caption text-muted-foreground border-t border-border/50 pt-4 m-0">
                Review and publication timelines vary depending on manuscript requirements, reviewer availability, revisions, and editorial decisions.
            </p>
        </section>
    );
}

export default memo(PublicationWorkflow);
