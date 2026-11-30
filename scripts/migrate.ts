import { migrate } from "../lib/db/postgres";

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("Set DATABASE_URL to a Postgres connection string, then run this again.");
    process.exit(1);
  }
  await migrate();
  console.log("Migrations are applied.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Migration failed.");
  process.exit(1);
});
