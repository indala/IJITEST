import "server-only";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { headers } from "next/headers";
import { compare, hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { authAccounts, authSessions, authVerifications, users } from "@/db/schema";
import { db } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { isUserRole } from "@/lib/auth-role";
import type { UserRole } from "@/db/types";

const authSecret = process.env["BETTER_AUTH_SECRET"]
    || process.env["NEXTAUTH_SECRET"]
    || process.env["JWT_SECRET"];

if (!authSecret) {
    throw new Error("Missing BETTER_AUTH_SECRET (or NEXTAUTH_SECRET/JWT_SECRET). Refusing to start with an insecure auth secret.");
}
if (authSecret.length < 32 || authSecret === "super_secret_key") {
    if (process.env.NODE_ENV === "production") {
        throw new Error("BETTER_AUTH_SECRET is weak or too short (< 32 chars). Refusing to start in production.");
    }
    console.warn("[Auth] WARNING: Better Auth secret is weak or too short. Generate a strong secret with: openssl rand -base64 32");
}

export const auth = betterAuth({
    appName: "IJITEST",
    baseURL: process.env["BETTER_AUTH_URL"] || process.env["NEXT_PUBLIC_APP_URL"],
    secret: authSecret,
    database: drizzleAdapter(db, {
        provider: "mysql",
        schema: {
            user: users,
            session: authSessions,
            account: authAccounts,
            verification: authVerifications,
        },
    }),
    user: {
        fields: {
            emailVerified: "isEmailVerified",
        },
        additionalFields: {
            role: {
                type: "string",
                required: true,
                input: false,
            },
            isActive: {
                type: "boolean",
                required: true,
                input: false,
            },
        },
    },
    emailAndPassword: {
        enabled: true,
        disableSignUp: true,
        minPasswordLength: 10,
        password: {
            hash: (password) => hash(password, 10),
            verify: ({ hash: passwordHash, password }) => compare(password, passwordHash),
        },
    },
    session: {
        expiresIn: 24 * 60 * 60,
        disableSessionRefresh: true,
    },
    advanced: {
        database: {
            generateId: "uuid",
        },
    },
    hooks: {
        before: createAuthMiddleware(async (context) => {
            if (context.path !== "/sign-in/email") return;

            const email = context.body?.email;
            if (typeof email !== "string") return;

            const rateCheck = await checkRateLimit({
                key: `login:${email.toLowerCase().trim()}`,
                max: 5,
                windowMs: 15 * 60 * 1000,
            });
            if (!rateCheck.allowed) {
                throw new APIError("TOO_MANY_REQUESTS", {
                    message: `Too many login attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
                });
            }

            const [user] = await db.select({ isActive: users.isActive })
                .from(users)
                .where(eq(users.email, email))
                .limit(1);

            if (!user || !user.isActive) {
                throw new APIError("UNAUTHORIZED", {
                    message: "Invalid email or password or account deactivated",
                });
            }
        }),
    },
});

type BetterAuthSession = typeof auth.$Infer.Session;
export type AppSession = Omit<BetterAuthSession, "user"> & {
    user: BetterAuthSession["user"] & { role: UserRole };
};

export async function getServerSession(): Promise<AppSession | null> {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;

    if (!isUserRole(session.user.role)) return null;

    return { ...session, user: { ...session.user, role: session.user.role } };
}
