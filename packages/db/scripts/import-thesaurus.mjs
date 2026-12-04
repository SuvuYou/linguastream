import path from "node:path";
import { fileURLToPath } from "node:url";
import * as dotenv from "dotenv";
import pg from "pg";
import { importThesaurus } from "../dist/dictionary/thesaurus.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../../.env"), quiet: true });

const [file] = process.argv.slice(2).filter((a) => a !== "--");
if (!file) {
  console.error(
    "Usage: pnpm db:import-thesaurus <openthesaurus.txt>\n" +
      "Download: openthesaurus.de → Download → OpenThesaurus-Textversion.zip (CC BY-SA 4.0), unzip openthesaurus.txt.",
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (repo-root .env).");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const stats = await importThesaurus(client, path.resolve(process.env.INIT_CWD ?? process.cwd(), file));
  console.log(
    `Imported ${stats.terms.toLocaleString("en")} terms in ${stats.sets.toLocaleString("en")} synonym sets in ${stats.seconds} s.`,
  );
} finally {
  await client.end();
}
