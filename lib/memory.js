const path = require("path");
const { ensureDir, loadJson, saveJson } = require("./fs-utils");

const DATA_ROOT = path.join(__dirname, "..", "data");
const SHORT_TERM_DIR = path.join(DATA_ROOT, "memory", "short_term");
const LONG_TERM_DIR = path.join(DATA_ROOT, "memory", "long_term");

const EMPTY_LONG_TERM_MEMORY = {
  profile: {
    name: "",
    preferences: [],
    projects: [],
  },
  growth: {
    goals: [],
    active_focus: [],
    strengths: [],
    risks: [],
    next_actions: [],
    last_checkpoint: null,
  },
  facts: [],
  open_loops: [],
  updated_at: null,
};

const CN_NAME_PATTERNS = [
  /(?:\u6211\u53eb|\u6211\u662f|\u53eb\u6211)\s*([A-Za-z0-9_\-\u4e00-\u9fa5]{2,20})/,
];
const EN_NAME_PATTERNS = [/my name is\s+([A-Za-z][A-Za-z0-9_\- ]{1,30})/i];

const CN_PREFERENCE_PATTERNS = [
  /\u6211\u559c\u6b22(.{1,30})/,
  /\u6211\u6bd4\u8f83\u559c\u6b22(.{1,30})/,
  /\u6211\u4e0d\u559c\u6b22(.{1,30})/,
];
const EN_PREFERENCE_PATTERNS = [
  /I like ([^.,!?]{1,40})/i,
  /I prefer ([^.,!?]{1,40})/i,
  /I do not like ([^.,!?]{1,40})/i,
];

const CN_PROJECT_PATTERNS = [
  /\u6211\u5728\u505a(.{1,40})/,
  /\u6211\u6b63\u5728\u505a(.{1,40})/,
  /\u6211\u7684\u9879\u76ee\u662f(.{1,40})/,
];
const EN_PROJECT_PATTERNS = [
  /I am building ([^.,!?]{1,50})/i,
  /I am working on ([^.,!?]{1,50})/i,
];

const CN_FACT_PATTERNS = [
  /\u6211\u5728([^\u3002\uff01\uff1f!?]{4,40})/,
  /\u6211\u662f([^\u3002\uff01\uff1f!?]{2,30})/,
];
const EN_FACT_PATTERNS = [/I am ([^.,!?]{3,40})/i];

const OPEN_LOOP_MARKERS = [
  "\u6211\u8981",
  "\u6211\u60f3",
  "\u63a5\u4e0b\u6765",
  "\u51c6\u5907",
  "\u6253\u7b97",
  "need to",
  "plan to",
  "next i will",
];

const GOAL_MARKERS = [
  "\u76ee\u6807",
  "\u6211\u60f3\u8981",
  "\u6211\u5e0c\u671b",
  "\u6211\u8981\u505a\u5230",
  "\u957f\u671f",
  "my goal",
  "i want to",
  "i want",
];

const RISK_MARKERS = [
  "\u62c5\u5fc3",
  "\u95ee\u9898",
  "\u5361\u4f4f",
  "\u96be\u70b9",
  "\u98ce\u9669",
  "risk",
  "blocked",
  "stuck",
];

const STRENGTH_MARKERS = [
  "\u6211\u64c5\u957f",
  "\u6211\u4f1a",
  "\u6211\u80fd",
  "i am good at",
  "my strength",
];

function shortTermPath(chatId) {
  return path.join(SHORT_TERM_DIR, `${chatId}.json`);
}

function longTermPath(chatId) {
  return path.join(LONG_TERM_DIR, `${chatId}.json`);
}

function getRecentConversation(chatId, maxMessages = 10) {
  const records = loadJson(shortTermPath(chatId), []);
  return records.slice(-maxMessages).map(({ role, content }) => ({ role, content }));
}

function appendConversationMessage(chatId, role, content) {
  const records = loadJson(shortTermPath(chatId), []);
  records.push({
    role,
    content,
    created_at: new Date().toISOString(),
  });
  saveJson(shortTermPath(chatId), records.slice(-50));
}

function clearConversation(chatId) {
  ensureDir(SHORT_TERM_DIR);
  saveJson(shortTermPath(chatId), []);
}

function loadLongTermMemory(chatId) {
  return loadJson(
    longTermPath(chatId),
    JSON.parse(JSON.stringify(EMPTY_LONG_TERM_MEMORY))
  );
}

function uniquePush(list, value, maxItems = 12) {
  if (!value || list.includes(value)) {
    return list;
  }
  return list.concat(value).slice(-maxItems);
}

function upsertFact(facts, text) {
  if (!text) {
    return facts;
  }

  const existing = facts.find((item) => item.text === text);
  if (existing) {
    existing.updated_at = new Date().toISOString();
    existing.count = (existing.count || 1) + 1;
    existing.confidence = Math.min(0.95, (existing.confidence || 0.6) + 0.05);
    return facts;
  }

  return facts
    .concat({
      text,
      confidence: 0.6,
      count: 1,
      updated_at: new Date().toISOString(),
    })
    .slice(-20);
}

function matchFirst(message, patterns) {
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return "";
}

function extractMatches(message, patterns) {
  const results = [];
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      results.push(match[1].trim());
    }
  }
  return results.filter(Boolean);
}

function normalizeMemoryText(value) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\u3002\uff01\uff1f!?]+$/, "");
}

function extractName(message) {
  return normalizeMemoryText(
    matchFirst(message, CN_NAME_PATTERNS) || matchFirst(message, EN_NAME_PATTERNS)
  );
}

function extractPreferences(message) {
  return extractMatches(message, CN_PREFERENCE_PATTERNS.concat(EN_PREFERENCE_PATTERNS))
    .map(normalizeMemoryText)
    .filter((value) => value.length >= 2);
}

function extractProjects(message) {
  return extractMatches(message, CN_PROJECT_PATTERNS.concat(EN_PROJECT_PATTERNS))
    .map(normalizeMemoryText)
    .filter((value) => value.length >= 2);
}

function extractOpenLoops(message) {
  const lowered = message.toLowerCase();
  if (!OPEN_LOOP_MARKERS.some((marker) => lowered.includes(marker.toLowerCase()))) {
    return [];
  }
  return [normalizeMemoryText(message)].filter((value) => value.length >= 4);
}

function extractFacts(message) {
  const results = [];
  for (const pattern of CN_FACT_PATTERNS.concat(EN_FACT_PATTERNS)) {
    const match = message.match(pattern);
    if (match) {
      results.push(normalizeMemoryText(match[0]));
    }
  }
  return results.filter((value) => value.length >= 4);
}

function pruneMemory(memory) {
  memory.profile.preferences = memory.profile.preferences.slice(-12);
  memory.profile.projects = memory.profile.projects.slice(-12);
  memory.growth.goals = memory.growth.goals.slice(-12);
  memory.growth.active_focus = memory.growth.active_focus.slice(-8);
  memory.growth.strengths = memory.growth.strengths.slice(-10);
  memory.growth.risks = memory.growth.risks.slice(-10);
  memory.growth.next_actions = memory.growth.next_actions.slice(-8);
  memory.facts = memory.facts
    .sort((a, b) => (b.count || 1) - (a.count || 1))
    .slice(0, 20);
  memory.open_loops = memory.open_loops.slice(-12);
  return memory;
}

function containsAny(message, markers) {
  const lowered = message.toLowerCase();
  return markers.some((marker) => lowered.includes(marker.toLowerCase()));
}

function captureGoal(message) {
  if (!containsAny(message, GOAL_MARKERS)) {
    return "";
  }
  return normalizeMemoryText(message);
}

function captureRisk(message) {
  if (!containsAny(message, RISK_MARKERS)) {
    return "";
  }
  return normalizeMemoryText(message);
}

function captureStrength(message) {
  if (!containsAny(message, STRENGTH_MARKERS)) {
    return "";
  }
  return normalizeMemoryText(message);
}

function inferNextAction(message) {
  if (!extractOpenLoops(message).length) {
    return "";
  }
  return normalizeMemoryText(message);
}

function summarizeGrowthState(memory) {
  const lines = [];
  for (const goal of memory.growth.goals || []) {
    lines.push(`goal: ${goal}`);
  }
  for (const focus of memory.growth.active_focus || []) {
    lines.push(`focus: ${focus}`);
  }
  for (const action of memory.growth.next_actions || []) {
    lines.push(`next_action: ${action}`);
  }
  for (const risk of memory.growth.risks || []) {
    lines.push(`risk: ${risk}`);
  }
  for (const strength of memory.growth.strengths || []) {
    lines.push(`strength: ${strength}`);
  }
  return lines;
}

function updateLongTermMemory(chatId, userMessage) {
  const memory = loadLongTermMemory(chatId);

  const extractedName = extractName(userMessage);
  if (extractedName) {
    memory.profile.name = extractedName;
  }

  for (const preference of extractPreferences(userMessage)) {
    memory.profile.preferences = uniquePush(memory.profile.preferences, preference);
  }

  for (const project of extractProjects(userMessage)) {
    memory.profile.projects = uniquePush(memory.profile.projects, project);
    memory.growth.active_focus = uniquePush(memory.growth.active_focus, project, 8);
  }

  for (const fact of extractFacts(userMessage)) {
    memory.facts = upsertFact(memory.facts, fact);
  }

  for (const loop of extractOpenLoops(userMessage)) {
    memory.open_loops = uniquePush(memory.open_loops, loop);
  }

  const goal = captureGoal(userMessage);
  if (goal) {
    memory.growth.goals = uniquePush(memory.growth.goals, goal);
  }

  const risk = captureRisk(userMessage);
  if (risk) {
    memory.growth.risks = uniquePush(memory.growth.risks, risk);
  }

  const strength = captureStrength(userMessage);
  if (strength) {
    memory.growth.strengths = uniquePush(memory.growth.strengths, strength);
  }

  const nextAction = inferNextAction(userMessage);
  if (nextAction) {
    memory.growth.next_actions = uniquePush(memory.growth.next_actions, nextAction);
  }

  memory.updated_at = new Date().toISOString();
  memory.growth.last_checkpoint = new Date().toISOString();
  saveJson(longTermPath(chatId), pruneMemory(memory));
}

module.exports = {
  appendConversationMessage,
  clearConversation,
  getRecentConversation,
  loadLongTermMemory,
  summarizeGrowthState,
  updateLongTermMemory,
};
