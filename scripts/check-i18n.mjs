// Checks that every locale file has exactly the keys of en.json and uses the
// same {placeholders} in each message. Exits with 1 on any mismatch.
//   pnpm i18n:check
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "src", "i18n", "locales");
const reference = "en.json";

/** Flattens nested messages to { "Namespace.key": "text" }. */
function flatten(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, String(value)]],
  );
}

const load = (file) => new Map(flatten(JSON.parse(readFileSync(join(dir, file), "utf8"))));
const placeholders = (text) =>
  [...text.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");

const base = load(reference);
const problems = [];

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== reference)) {
  const messages = load(file);
  for (const key of base.keys()) {
    if (!messages.has(key)) problems.push(`${file}: missing key ${key}`);
  }
  for (const [key, text] of messages) {
    if (!base.has(key)) {
      problems.push(`${file}: key not in ${reference}: ${key}`);
    } else if (placeholders(text) !== placeholders(base.get(key))) {
      problems.push(
        `${file}: ${key} uses {${placeholders(text)}}, ${reference} uses {${placeholders(base.get(key))}}`,
      );
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} translation problem(s)`);
  process.exit(1);
}
console.log(`Translations OK: ${base.size} keys, all locales match ${reference}`);
