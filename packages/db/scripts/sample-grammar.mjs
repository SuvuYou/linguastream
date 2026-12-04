import path from "node:path";
import { fileURLToPath } from "node:url";
import * as dotenv from "dotenv";
import pg from "pg";
import { scoreFile, writeSample } from "../dist/grammar/sample.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../../../.env"), quiet: true });
const cwd = process.env.INIT_CWD ?? process.cwd();
const args = process.argv.slice(2).filter((a) => a !== "--");
const pct = (a, b) => (b ? `${((100 * (b - a)) / b).toFixed(1)} % right (${b - a} of ${b})` : "none");

if (args[0] === "--score") {
  if (!args[1]) {
    console.error("Usage: pnpm db:sample-grammar --score <grammar-sample.md>");
    process.exit(1);
  }
  const score = await scoreFile(path.resolve(cwd, args[1]));
  console.log(`All phrases: ${pct(score.wrong, score.phrases)}`);
  for (const [reason, s] of Object.entries(score.byReason)) console.log(`  ${reason}: ${pct(s.wrong, s.phrases)}`);
  process.exit(0);
}

const [email, out = "data-import/grammar-sample.md"] = args;
if (!email) {
  console.error("Usage: pnpm db:sample-grammar <your account email> [output.md]\nSamples lines from your own ready German tracks only.");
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
  const n = await writeSample(client, email, file);
  console.log(`Wrote ${n} lines to ${file}. Tick the wrong phrases, then run: pnpm db:sample-grammar --score ${out}`);
} finally {
  await client.end();
}
