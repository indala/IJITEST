import ApplicationsRegistry from '@/features/applications/components/ApplicationsRegistry';

export const metadata = {
    title: "Reviewer Applications",
};

export default function ManageApplicationsPage() {
    return (
        <div className="min-h-[calc(100dvh-100px)] flex flex-col">
            <ApplicationsRegistry role="admin" />
        </div>
    );
}
