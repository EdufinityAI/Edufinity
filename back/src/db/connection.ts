import { Pool } from "pg";

export function createPostgresPool(databaseUrl: string) {
  return new Pool({
    connectionString: withVerifiedSsl(databaseUrl),
    max: 10,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 30_000,
    query_timeout: 35_000,
  });
}

function withVerifiedSsl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  if (url.searchParams.get("sslmode") === "require") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}
