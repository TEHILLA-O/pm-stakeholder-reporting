import { migrate, seedIfEmpty } from "../lib/db/postgres";

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("Set DATABASE_URL to a Postgres connection string, then run this again.");
    process.exit(1);
  }
  await migrate();
  const seeded = await seedIfEmpty();
  console.log(seeded ? "Demo portfolio seeded." : "The database already has projects, so nothing was replaced.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exit(1);
});
