const fs = require("fs");
const path = require("path");
const { loadLongTermMemory } = require("../../lib/memory");

const userId = process.argv[2];

if (!userId) {
  console.log("Usage: node scripts/memory/inspect-memory.js <telegram_chat_id>");
  process.exit(0);
}

const memory = loadLongTermMemory(userId);
console.log(JSON.stringify(memory, null, 2));

const shortTermPath = path.join(__dirname, "..", "..", "data", "memory", "short_term", `${userId}.json`);
if (fs.existsSync(shortTermPath)) {
  console.log("\nRecent short-term memory:");
  console.log(fs.readFileSync(shortTermPath, "utf8"));
}
