const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { ensureDir, listFilesRecursively, loadJson, saveJson } = require("./fs-utils");

const DATA_ROOT = path.join(__dirname, "..", "data");
const CACHE_DIR = path.join(DATA_ROOT, "cache");
const EXTERNAL_KB_DIR = path.join(DATA_ROOT, "kb", "external");
const SUMMARY_DIR = path.join(DATA_ROOT, "kb", "summaries");
const SOURCES_PATH = path.join(__dirname, "..", "config", "sources.json");
const CACHE_INDEX_PATH = path.join(CACHE_DIR, "index.json");

const FRESH_INFO_TRIGGERS = [
  "latest",
  "today",
  "recent",
  "news",
  "price",
  "update",
  "\u4eca\u5929",
  "\u6700\u65b0",
  "\u6700\u8fd1",
  "\u65b0\u95fb",
  "\u4ef7\u683c",
  "\u73b0\u5728",
];

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim();
}

function safeSlug(value) {
  return value.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/-+/g, "-");
}

function shouldUseFreshInfo(message) {
  const lowered = message.toLowerCase();
  return FRESH_INFO_TRIGGERS.some((trigger) => lowered.includes(trigger.toLowerCase()));
}

function isFresh(updatedAt, freshnessHours) {
  if (!updatedAt) {
    return false;
  }
  const ageMs = Date.now() - new Date(updatedAt).getTime();
  return ageMs <= freshnessHours * 60 * 60 * 1000;
}

function scoreFreshInfo(query, text) {
  const loweredText = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .reduce((score, token) => score + (loweredText.includes(token) ? 1 : 0), 0);
}

function searchExternalKnowledge(query, maxItems = 3, freshnessHours = 72) {
  const files = listFilesRecursively(EXTERNAL_KB_DIR, ".json");
  return files
    .map((filePath) => loadJson(filePath, {}))
    .filter((item) => item.summary && isFresh(item.updated_at, freshnessHours))
    .map((item) => ({
      ...item,
      score: scoreFreshInfo(query, `${item.title || ""} ${item.summary || ""}`),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function summarizeText(text, maxLength = 320) {
  const cleaned = normalizeText(text);
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  const sentences = cleaned.split(/(?<=[.!?\u3002\uff01\uff1f])\s+/);
  let summary = "";
  for (const sentence of sentences) {
    const next = `${summary} ${sentence}`.trim();
    if (next.length > maxLength) {
      break;
    }
    summary = next;
  }
  return summary || cleaned.slice(0, maxLength);
}

function hashText(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

async function fetchUrl(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "zero2076-bot/1.0",
      accept: "text/html,application/json,application/xml,text/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }

  const body = await response.text();
  return {
    body,
    contentType: response.headers.get("content-type") || "",
  };
}

function baseItem(source, id, title, url, summary) {
  return {
    id,
    title: normalizeText(stripHtml(title || source.id)),
    url: url || source.url,
    topic: source.topic,
    summary: summarizeText(stripHtml(summary || "")),
    source_id: source.id,
    updated_at: new Date().toISOString(),
  };
}

function parseRss(xml, source) {
  const items = [];
  const matches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  for (const itemXml of matches.slice(0, source.limit || 10)) {
    const title = (itemXml.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || source.id;
    const link = (itemXml.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || source.url;
    const description = (itemXml.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || "";
    items.push(
      baseItem(
        source,
        `${source.id}-${safeSlug(link).slice(0, 48)}`,
        title,
        link.trim(),
        description
      )
    );
  }
  return items;
}

function parsePage(body, source) {
  const title = (body.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || source.id;
  return [baseItem(source, source.id, title, source.url, stripHtml(body))];
}

function parseGithubReleases(body, source) {
  const releases = JSON.parse(body);
  return releases.slice(0, source.limit || 5).map((release) =>
    baseItem(
      source,
      `${source.id}-${release.id}`,
      release.name || release.tag_name || source.id,
      release.html_url || source.url,
      [release.tag_name, release.name, release.body].filter(Boolean).join(". ")
    )
  );
}

function loadCacheIndex() {
  return loadJson(CACHE_INDEX_PATH, {});
}

function saveCacheIndex(index) {
  saveJson(CACHE_INDEX_PATH, index);
}

function writeItemFiles(item) {
  const targetPath = path.join(EXTERNAL_KB_DIR, `${item.id}.json`);
  saveJson(targetPath, item);

  const summaryPath = path.join(SUMMARY_DIR, `${item.id}.md`);
  fs.writeFileSync(
    summaryPath,
    `---\nid: ${item.id}\ntitle: ${item.title}\ntype: external\nsource: ${item.url}\nupdated_at: ${item.updated_at}\n---\n\n${item.summary}\n`,
    "utf8"
  );
}

async function updateSources() {
  ensureDir(CACHE_DIR);
  ensureDir(EXTERNAL_KB_DIR);
  ensureDir(SUMMARY_DIR);

  const sources = loadJson(SOURCES_PATH, []);
  const cacheIndex = loadCacheIndex();
  const allItems = [];

  for (const source of sources) {
    const fetched = await fetchUrl(source.url);
    const bodyHash = hashText(fetched.body);
    const cachePath = path.join(CACHE_DIR, `${source.id}.txt`);
    fs.writeFileSync(cachePath, fetched.body, "utf8");

    const previous = cacheIndex[source.id];
    if (previous && previous.hash === bodyHash) {
      cacheIndex[source.id] = {
        ...previous,
        checked_at: new Date().toISOString(),
      };
      continue;
    }

    let parsedItems = [];
    if (source.type === "rss") {
      parsedItems = parseRss(fetched.body, source);
    } else if (source.type === "github_releases") {
      parsedItems = parseGithubReleases(fetched.body, source);
    } else {
      parsedItems = parsePage(fetched.body, source);
    }

    const uniqueItems = [];
    const seen = new Set();
    for (const item of parsedItems) {
      const dedupeKey = `${item.url}::${item.title}`;
      if (seen.has(dedupeKey)) {
        continue;
      }
      seen.add(dedupeKey);
      writeItemFiles(item);
      uniqueItems.push(item);
      allItems.push(item);
    }

    cacheIndex[source.id] = {
      hash: bodyHash,
      checked_at: new Date().toISOString(),
      item_count: uniqueItems.length,
    };
  }

  saveCacheIndex(cacheIndex);
  return allItems;
}

module.exports = {
  searchExternalKnowledge,
  shouldUseFreshInfo,
  updateSources,
};
