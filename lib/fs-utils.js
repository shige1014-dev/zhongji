const fs = require("fs");
const path = require("path");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function loadJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (fallback !== null) {
      return fallback;
    }
    throw error;
  }
}

function saveJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf8");
}

function readText(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function listFilesRecursively(rootDir, extensionFilter = null) {
  if (!fs.existsSync(rootDir)) {
    return [];
  }

  const results = [];
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursively(fullPath, extensionFilter));
      continue;
    }
    if (!extensionFilter || fullPath.endsWith(extensionFilter)) {
      results.push(fullPath);
    }
  }
  return results;
}

module.exports = {
  ensureDir,
  listFilesRecursively,
  loadJson,
  readText,
  saveJson,
};
