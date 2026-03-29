const path = require("path");
const { listFilesRecursively, readText } = require("./fs-utils");

const KB_ROOT = path.join(__dirname, "..", "data", "kb");
const CONTENT_DIRS = [
  path.join(KB_ROOT, "core"),
  path.join(KB_ROOT, "external"),
  path.join(KB_ROOT, "summaries"),
];

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/\r/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  return normalizeText(text).split(" ").filter(Boolean);
}

function extractFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) {
    return { metadata: {}, body: content.trim() };
  }

  const rawMetadata = match[1];
  const metadata = {};
  for (const line of rawMetadata.split("\n")) {
    const dividerIndex = line.indexOf(":");
    if (dividerIndex === -1) {
      continue;
    }
    const key = line.slice(0, dividerIndex).trim();
    const value = line.slice(dividerIndex + 1).trim();
    metadata[key] = value;
  }

  return {
    metadata,
    body: content.slice(match[0].length).trim(),
  };
}

function scoreDocument(queryTokens, documentText) {
  const lowered = normalizeText(documentText);
  let score = 0;
  for (const token of queryTokens) {
    if (!token) {
      continue;
    }
    if (lowered.includes(token)) {
      score += token.length > 2 ? 2 : 1;
    }
  }
  return score;
}

function loadKnowledgeDocuments() {
  const files = CONTENT_DIRS.flatMap((dir) => listFilesRecursively(dir, ".md"));
  return files.map((filePath) => {
    const content = readText(filePath);
    const parsed = extractFrontmatter(content);
    return {
      id: parsed.metadata.id || path.basename(filePath, ".md"),
      title: parsed.metadata.title || path.basename(filePath, ".md"),
      body: parsed.body,
      snippet: parsed.body.replace(/\s+/g, " ").slice(0, 220),
      filePath,
    };
  });
}

function searchKnowledge(query, maxItems = 3) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) {
    return [];
  }

  return loadKnowledgeDocuments()
    .map((document) => ({
      ...document,
      score: scoreDocument(queryTokens, `${document.title}\n${document.body}`),
    }))
    .filter((document) => document.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);
}

module.exports = {
  searchKnowledge,
};
