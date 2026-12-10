import { createHash } from "node:crypto";

export function sha256Bytes(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
}

export async function sha256File(file: File): Promise<string> {
    return sha256Bytes(new Uint8Array(await file.arrayBuffer()));
}
