import { getServerSession, type AppSession } from "@/lib/auth";
import type { UserRole } from "@/db/types";

export async function getAuthorizedSession(
    roles?: readonly UserRole[],
): Promise<AppSession | null> {
    const session = await getServerSession();

    if (!session?.user) return null;
    if (roles && !roles.includes(session.user.role)) return null;

    return session;
}
