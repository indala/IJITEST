import type { UserRole } from "@/db/types";

export function isUserRole(role: unknown): role is UserRole {
    return role === "admin" || role === "editor" || role === "reviewer" || role === "author";
}
