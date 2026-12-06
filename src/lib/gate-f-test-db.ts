import { execFile } from "node:child_process";
import { promisify } from "node:util";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "@/db/schema";

const execFileAsync = promisify(execFile);

export interface TestDbConfig {
    url: string;
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
}

/**
 * Fail-closed parser for the isolated Gate F test database URL.
 * Refuses to run if the URL is missing, points to a non-local host,
 * or targets a database name that does not end with `_test`.
 */
export function parseSafeTestDbUrl(rawUrl: string | undefined = process.env["GATE_F_TEST_DB_URL"]): TestDbConfig {
    if (!rawUrl || !rawUrl.trim()) {
        throw new Error("GATE_F_TEST_DB_URL is required for real MySQL integration tests (fail-closed).");
    }

    let parsed: URL;
    try {
        parsed = new URL(rawUrl.trim());
    } catch {
        throw new Error("GATE_F_TEST_DB_URL must be a valid mysql:// URL.");
    }

    if (parsed.protocol !== "mysql:") {
        throw new Error(`Unsupported protocol "${parsed.protocol}" in GATE_F_TEST_DB_URL.`);
    }

    const host = parsed.hostname.toLowerCase();
    if (host !== "127.0.0.1" && host !== "localhost") {
        throw new Error(`Refusing to run integration tests against non-local host "${host}".`);
    }

    const database = parsed.pathname.replace(/^\/+/, "");
    if (!database || !database.endsWith("_test")) {
        throw new Error(`Refusing to run integration tests against database "${database}" (must end with "_test").`);
    }

    return {
        url: rawUrl.trim(),
        host,
        port: parsed.port ? Number(parsed.port) : 3306,
        user: decodeURIComponent(parsed.username || "root"),
        password: decodeURIComponent(parsed.password || ""),
        database,
    };
}

export async function createTestDbPool(config: TestDbConfig) {
    const pool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        ssl: { rejectUnauthorized: false },
        waitForConnections: true,
        connectionLimit: 10,
        multipleStatements: true,
    });
    const db = drizzle(pool, { schema, mode: "default" });
    return { pool, db };
}

/**
 * Resets the isolated `*_test` database and pushes `src/db/schema.ts` via drizzle-kit
 * with explicit test-only DB_* env overrides (never reading production `.env`).
 */
export async function resetAndMigrateTestDb(pool: mysql.Pool, config: TestDbConfig): Promise<void> {
    const { database } = config;
    if (!database.endsWith("_test")) {
        throw new Error(`Refusing to reset non-test database "${database}".`);
    }

    const conn = await pool.getConnection();
    try {
        await conn.query("SET FOREIGN_KEY_CHECKS = 0");
        const [tables] = await conn.query<mysql.RowDataPacket[]>(
            "SELECT table_name FROM information_schema.tables WHERE table_schema = ?",
            [database],
        );
        for (const row of tables) {
            const tableName = String(row["table_name"] ?? row["TABLE_NAME"]);
            if (tableName) {
                await conn.query(`DROP TABLE IF EXISTS \`${tableName.replaceAll("`", "")}\``);
            }
        }
        await conn.query("SET FOREIGN_KEY_CHECKS = 1");
    } finally {
        conn.release();
    }

    const drizzleBin = process.platform === "win32" ? "npx.cmd" : "npx";
    await execFileAsync(drizzleBin, ["drizzle-kit", "push", "--force"], {
        cwd: process.cwd(),
        shell: process.platform === "win32",
        env: {
            ...process.env,
            DB_HOST: config.host,
            DB_PORT: String(config.port),
            DB_USER: config.user,
            DB_PASSWORD: config.password,
            DB_NAME: config.database,
        },
    });
}
