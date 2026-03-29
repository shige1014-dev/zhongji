const fs = require("fs");
const path = require("path");
const { ensureDir } = require("../../lib/fs-utils");

const sourcePath = path.join(__dirname, "..", "..", "test.txt");
const targetDir = path.join(__dirname, "..", "..", "data", "kb", "core");
const targetPath = path.join(targetDir, "legacy-notes.md");

ensureDir(targetDir);

if (!fs.existsSync(sourcePath)) {
  console.log("No legacy source file found. Nothing to rebuild.");
  process.exit(0);
}

const content = fs.readFileSync(sourcePath, "utf8").trim();
const markdown = `---\nid: legacy-notes\ntitle: Legacy notes\ntype: core\nsource: local\ntags: notes\nupdated_at: ${new Date().toISOString()}\n---\n\n${content}\n`;

fs.writeFileSync(targetPath, markdown, "utf8");
console.log(`Wrote ${targetPath}`);
