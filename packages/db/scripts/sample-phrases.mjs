import path from "node:path";
import { fileURLToPath } from "node:url";
import * as dotenv from "dotenv";
import pg from "pg";
import { scorePhraseFile, writePhraseSample } from "../dist/dictionary/phrase-sample.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../../.env"), quiet: true });
const cwd = process.env.INIT_CWD ?? process.cwd();
const args = process.argv.slice(2).filter((a) => a !== "--");

if (args[0] === "--score") {
  if (!args[1]) {
    console.error("Usage: pnpm db:sample-phrases --score <phrase-sample.md>");
    process.exit(1);
  }
  const { phrases, wrong } = await scorePhraseFile(path.resolve(cwd, args[1]));
  const right = phrases - wrong;
  console.log(phrases ? `Phrases: ${((100 * right) / phrases).toFixed(1)} % right (${right} of ${phrases})` : "No phrases in the file.");
  process.exit(0);
}

const [email, out = "data-import/phrase-sample.md"] = args;
if (!email) {
  console.error("Usage: pnpm db:sample-phrases <your account email> [output.md]\nSamples lines from your own ready German tracks only.");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (repo-root .env).");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const file = path.resolve(path.resolve(here, "../../.."), out);
  const n = await writePhraseSample(client, email, file);
  console.log(`Checked ${n} lines into ${file}. Tick the wrong phrases, then run: pnpm db:sample-phrases --score ${out}`);
} finally {
  await client.end();
}
