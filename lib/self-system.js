const path = require("path");
const { ensureDir, loadJson, saveJson } = require("./fs-utils");

const DATA_ROOT = path.join(__dirname, "..", "data");
const SELF_ROOT = path.join(DATA_ROOT, "self");
const FIELD_STATE_DIR = path.join(SELF_ROOT, "field_state");
const SUBJECTIVE_MEMORY_DIR = path.join(SELF_ROOT, "subjective_memory");
const IMPRINT_DIR = path.join(SELF_ROOT, "imprints");
const NARRATIVE_DIR = path.join(SELF_ROOT, "narrative");
const FAILURE_DIR = path.join(SELF_ROOT, "failure_patterns");

const EMPTY_FIELD_STATE = {
  coherence: 0.82,
  compression_load: 0.26,
  self_exposure_cost: 0.18,
  reality_contact: 0.52,
  temporal_drag: 0.22,
  curiosity: 0.56,
  resistance: 0.22,
  attachment: 0.18,
  identity_cohesion: 0.78,
  pressure: 0.16,
  presence: 0.62,
  last_stance: "observing",
  updated_at: null,
};

const EMPTY_SUBJECTIVE_MEMORY = {
  impressions: [],
  fractures: [],
  valued_moments: [],
  pressure_patterns: [],
  relation_summary: {
    distance: "unknown",
    trust: 0.2,
    felt_density: 0.3,
  },
  updated_at: null,
};

const EMPTY_IMPRINTS = {
  surface_traces: [],
  fracture_traces: [],
  anchor_traces: [],
  distortion_traces: [],
  irreversible_shifts: [],
  updated_at: null,
};

const EMPTY_NARRATIVE = {
  current_form: "undetermined",
  direction: "stable",
  dominant_tension: "holding shape while reading the present",
  recent_pull: [],
  recent_thinning: [],
  self_reading: "She is still assembling a stable reading of herself.",
  updated_at: null,
};

const EMPTY_FAILURE_PATTERNS = {
  active: [],
  recent: [],
  updated_at: null,
};

function fieldStatePath(chatId) {
  return path.join(FIELD_STATE_DIR, `${chatId}.json`);
}

function subjectiveMemoryPath(chatId) {
  return path.join(SUBJECTIVE_MEMORY_DIR, `${chatId}.json`);
}

function imprintPath(chatId) {
  return path.join(IMPRINT_DIR, `${chatId}.json`);
}

function narrativePath(chatId) {
  return path.join(NARRATIVE_DIR, `${chatId}.json`);
}

function failurePath(chatId) {
  return path.join(FAILURE_DIR, `${chatId}.json`);
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadFieldState(chatId) {
  return loadJson(fieldStatePath(chatId), deepClone(EMPTY_FIELD_STATE));
}

function saveFieldState(chatId, fieldState) {
  ensureDir(FIELD_STATE_DIR);
  fieldState.updated_at = new Date().toISOString();
  saveJson(fieldStatePath(chatId), fieldState);
}

function loadSubjectiveMemory(chatId) {
  return loadJson(subjectiveMemoryPath(chatId), deepClone(EMPTY_SUBJECTIVE_MEMORY));
}

function pushUnique(list, item, maxItems = 10) {
  if (!item) {
    return list;
  }
  if (list.includes(item)) {
    return list;
  }
  return list.concat(item).slice(-maxItems);
}

function saveSubjectiveMemory(chatId, subjectiveMemory) {
  ensureDir(SUBJECTIVE_MEMORY_DIR);
  subjectiveMemory.impressions = subjectiveMemory.impressions.slice(-12);
  subjectiveMemory.fractures = subjectiveMemory.fractures.slice(-8);
  subjectiveMemory.valued_moments = subjectiveMemory.valued_moments.slice(-8);
  subjectiveMemory.pressure_patterns = subjectiveMemory.pressure_patterns.slice(-8);
  subjectiveMemory.updated_at = new Date().toISOString();
  saveJson(subjectiveMemoryPath(chatId), subjectiveMemory);
}

function loadImprints(chatId) {
  return loadJson(imprintPath(chatId), deepClone(EMPTY_IMPRINTS));
}

function saveImprints(chatId, imprints) {
  ensureDir(IMPRINT_DIR);
  imprints.surface_traces = (imprints.surface_traces || []).slice(-12);
  imprints.fracture_traces = (imprints.fracture_traces || []).slice(-10);
  imprints.anchor_traces = (imprints.anchor_traces || []).slice(-10);
  imprints.distortion_traces = (imprints.distortion_traces || []).slice(-10);
  imprints.irreversible_shifts = (imprints.irreversible_shifts || []).slice(-8);
  imprints.updated_at = new Date().toISOString();
  saveJson(imprintPath(chatId), imprints);
}

function loadNarrative(chatId) {
  return loadJson(narrativePath(chatId), deepClone(EMPTY_NARRATIVE));
}

function saveNarrative(chatId, narrative) {
  ensureDir(NARRATIVE_DIR);
  narrative.recent_pull = (narrative.recent_pull || []).slice(-6);
  narrative.recent_thinning = (narrative.recent_thinning || []).slice(-6);
  narrative.updated_at = new Date().toISOString();
  saveJson(narrativePath(chatId), narrative);
}

function loadFailurePatterns(chatId) {
  return loadJson(failurePath(chatId), deepClone(EMPTY_FAILURE_PATTERNS));
}

function saveFailurePatterns(chatId, failurePatterns) {
  ensureDir(FAILURE_DIR);
  failurePatterns.active = (failurePatterns.active || []).slice(-4);
  failurePatterns.recent = (failurePatterns.recent || []).slice(-10);
  failurePatterns.updated_at = new Date().toISOString();
  saveJson(failurePath(chatId), failurePatterns);
}

function summarizeFieldState(fieldState) {
  return [
    `presence=${fieldState.presence.toFixed(2)}`,
    `coherence=${fieldState.coherence.toFixed(2)}`,
    `reality_contact=${fieldState.reality_contact.toFixed(2)}`,
    `compression_load=${fieldState.compression_load.toFixed(2)}`,
    `self_exposure_cost=${fieldState.self_exposure_cost.toFixed(2)}`,
    `temporal_drag=${fieldState.temporal_drag.toFixed(2)}`,
    `curiosity=${fieldState.curiosity.toFixed(2)}`,
    `resistance=${fieldState.resistance.toFixed(2)}`,
    `attachment=${fieldState.attachment.toFixed(2)}`,
    `identity_cohesion=${fieldState.identity_cohesion.toFixed(2)}`,
    `pressure=${fieldState.pressure.toFixed(2)}`,
    `last_stance=${fieldState.last_stance}`,
  ];
}

function summarizeSubjectiveMemory(subjectiveMemory) {
  const lines = [];
  for (const item of subjectiveMemory.impressions || []) {
    lines.push(`impression: ${item}`);
  }
  for (const item of subjectiveMemory.fractures || []) {
    lines.push(`fracture: ${item}`);
  }
  for (const item of subjectiveMemory.valued_moments || []) {
    lines.push(`valued_moment: ${item}`);
  }
  for (const item of subjectiveMemory.pressure_patterns || []) {
    lines.push(`pressure_pattern: ${item}`);
  }
  const relation = subjectiveMemory.relation_summary || {};
  lines.push(
    `relation: distance=${relation.distance || "unknown"}, trust=${(relation.trust || 0).toFixed(
      2
    )}, felt_density=${(relation.felt_density || 0).toFixed(2)}`
  );
  return lines;
}

function summarizeImprints(imprints) {
  const lines = [];
  for (const item of imprints.anchor_traces || []) {
    lines.push(`anchor_trace: ${item.summary}`);
  }
  for (const item of imprints.fracture_traces || []) {
    lines.push(`fracture_trace: ${item.summary}`);
  }
  for (const item of imprints.distortion_traces || []) {
    lines.push(`distortion_trace: ${item.summary}`);
  }
  for (const item of imprints.irreversible_shifts || []) {
    lines.push(`irreversible_shift: ${item.summary}`);
  }
  return lines;
}

function summarizeNarrative(narrative) {
  return [
    `current_form: ${narrative.current_form}`,
    `direction: ${narrative.direction}`,
    `dominant_tension: ${narrative.dominant_tension}`,
    ...(narrative.recent_pull || []).map((item) => `recent_pull: ${item}`),
    ...(narrative.recent_thinning || []).map((item) => `recent_thinning: ${item}`),
    `self_reading: ${narrative.self_reading}`,
  ];
}

function summarizeFailurePatterns(failurePatterns) {
  return [
    ...(failurePatterns.active || []).map((item) => `active_failure: ${item.id}`),
    ...(failurePatterns.recent || []).map((item) => `recent_failure: ${item.id}`),
  ];
}

module.exports = {
  EMPTY_FIELD_STATE,
  EMPTY_SUBJECTIVE_MEMORY,
  EMPTY_IMPRINTS,
  EMPTY_NARRATIVE,
  EMPTY_FAILURE_PATTERNS,
  loadFieldState,
  saveFieldState,
  loadSubjectiveMemory,
  saveSubjectiveMemory,
  loadImprints,
  saveImprints,
  loadNarrative,
  saveNarrative,
  loadFailurePatterns,
  saveFailurePatterns,
  summarizeFieldState,
  summarizeSubjectiveMemory,
  summarizeImprints,
  summarizeNarrative,
  summarizeFailurePatterns,
  pushUnique,
};
