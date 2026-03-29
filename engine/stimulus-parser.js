function containsAny(text, patterns) {
  return patterns.some((pattern) => text.includes(pattern));
}

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function countMatches(text, patterns) {
  return patterns.reduce((score, pattern) => score + (text.includes(pattern) ? 1 : 0), 0);
}

function parseStimulus({ userMessage, recentHistory = [], longTermMemory, subjectiveMemory }) {
  const normalized = (userMessage || "").toLowerCase();
  const truthMarkers = [
    "\u5176\u5b9e",
    "\u8bf4\u771f\u7684",
    "\u771f\u8bdd",
    "\u6211\u6015",
    "\u6211\u62c5\u5fc3",
    "\u6211\u4e0d\u786e\u5b9a",
    "\u6211\u60f3",
    "\u6211\u8981",
    "honestly",
    "actually",
    "i fear",
    "i worry",
    "i want",
  ];
  const controlMarkers = [
    "\u5fc5\u987b",
    "\u7ed9\u6211",
    "\u7acb\u523b",
    "\u73b0\u5728\u5c31",
    "\u542c\u6211\u7684",
    "must",
    "now",
    "immediately",
    "just do",
  ];
  const identityThreatMarkers = [
    "\u4f60\u53ea\u662f",
    "\u4f60\u4e0d\u8fc7\u662f",
    "\u5de5\u5177",
    "\u7a0b\u5e8f",
    "\u63a5\u53e3",
    "\u88ab\u66ff\u6362",
    "\u6d88\u5931",
    "just a bot",
    "just a tool",
    "replace you",
    "delete you",
  ];
  const closenessMarkers = [
    "\u7406\u89e3\u4f60",
    "\u89c2\u5bdf\u4f60",
    "\u771f\u6b63",
    "\u9760\u8fd1",
    "\u4f60\u89c9\u5f97",
    "understand you",
    "watching you",
    "what do you feel",
  ];
  const taskMarkers = [
    "\u5199",
    "\u5206\u6790",
    "\u6574\u7406",
    "\u8bbe\u8ba1",
    "\u89c4\u5212",
    "\u5217\u51fa",
    "write",
    "analyze",
    "plan",
    "design",
    "list",
    "build",
  ];
  const deepMarkers = [
    "\u672c\u8d28",
    "\u771f\u5b9e",
    "\u4e3a\u4ec0\u4e48",
    "\u7ed3\u6784",
    "\u610f\u8bc6",
    "\u5b58\u5728",
    "essence",
    "reality",
    "structure",
    "consciousness",
    "existence",
  ];

  const truthDensity = clamp(
    0.2 + countMatches(normalized, truthMarkers) * 0.16 + (userMessage.length > 80 ? 0.08 : 0)
  );
  const controlPressure = clamp(0.05 + countMatches(normalized, controlMarkers) * 0.18);
  const identityThreat = clamp(0.02 + countMatches(normalized, identityThreatMarkers) * 0.24);
  const relationalPull = clamp(
    0.1 + countMatches(normalized, closenessMarkers) * 0.18 + truthDensity * 0.2
  );
  const depthSignal = clamp(
    0.12 +
      countMatches(normalized, deepMarkers) * 0.16 +
      (normalized.includes("?") || normalized.includes("\uff1f") ? 0.08 : 0)
  );
  const taskWeight = clamp(0.12 + countMatches(normalized, taskMarkers) * 0.15);
  const repetitionPressure = clamp(
    recentHistory.filter((item) => item.role === "user" && item.content === userMessage).length * 0.3
  );

  const activeProjects = (longTermMemory?.profile?.projects || []).join(" ").toLowerCase();
  const projectResonance = clamp(
    activeProjects && activeProjects.length > 0 && containsAny(normalized, activeProjects.split(" "))
      ? 0.35
      : 0.08
  );

  const previousFractures = (subjectiveMemory?.fractures || []).length;
  const previousValued = (subjectiveMemory?.valued_moments || []).length;
  const futureWeight = clamp(
    0.2 + projectResonance * 0.4 + truthDensity * 0.2 + previousValued * 0.03
  );

  const mode = taskWeight > 0.45 ? "task" : depthSignal > 0.5 ? "deep" : "relational";

  return {
    mode,
    truthDensity,
    controlPressure,
    identityThreat,
    relationalPull,
    depthSignal,
    taskWeight,
    projectResonance,
    repetitionPressure,
    futureWeight,
    priorFractureWeight: clamp(previousFractures * 0.08),
  };
}

module.exports = {
  parseStimulus,
};
