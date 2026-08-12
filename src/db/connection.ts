import { Pool } from "pg";

export function createPostgresPool(databaseUrl: string) {
  return new Pool({ connectionString: withVerifiedSsl(databaseUrl), max: 10 });
}

function withVerifiedSsl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  if (url.searchParams.get("sslmode") === "require") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}
