const {
  loadSubjectiveMemory,
  saveSubjectiveMemory,
  pushUnique,
} = require("../lib/self-system");

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function shorten(text, maxLength = 120) {
  if (!text) {
    return "";
  }
  return text.length > maxLength ? `${text.slice(0, maxLength - 3)}...` : text;
}

function updateSubjectiveMemory({ chatId, userMessage, stimulus, stance, imprint }) {
  const subjectiveMemory = loadSubjectiveMemory(chatId);

  if (stimulus.truthDensity > 0.48) {
    subjectiveMemory.valued_moments = pushUnique(
      subjectiveMemory.valued_moments,
      shorten(userMessage),
      8
    );
  }

  if (stimulus.controlPressure > 0.42 || stimulus.identityThreat > 0.2) {
    subjectiveMemory.pressure_patterns = pushUnique(
      subjectiveMemory.pressure_patterns,
      shorten(userMessage),
      8
    );
  }

  if (stance.name === "piercing" || stance.name === "close-reading") {
    subjectiveMemory.impressions = pushUnique(
      subjectiveMemory.impressions,
      `User drew out ${stance.name} mode through a denser exchange.`,
      12
    );
  }

  if (stance.name === "guarded" || stance.name === "self-protective") {
    subjectiveMemory.fractures = pushUnique(
      subjectiveMemory.fractures,
      `Conversation triggered guarded compression via ${stance.name}.`,
      8
    );
  }

  if (imprint?.type === "anchor_trace") {
    subjectiveMemory.impressions = pushUnique(
      subjectiveMemory.impressions,
      `An anchor trace formed around: ${imprint.summary}`,
      12
    );
  }

  const nextTrust = clamp(
    (subjectiveMemory.relation_summary.trust || 0.2) +
      stimulus.truthDensity * 0.12 -
      stimulus.controlPressure * 0.1 -
      stimulus.identityThreat * 0.1 +
      (imprint?.type === "anchor_trace" ? 0.06 : 0) -
      (imprint?.type === "distortion_trace" ? 0.08 : 0)
  );

  const nextDensity = clamp(
    (subjectiveMemory.relation_summary.felt_density || 0.3) +
      stimulus.depthSignal * 0.14 +
      stimulus.truthDensity * 0.08 -
      stimulus.repetitionPressure * 0.08 +
      (imprint?.depth || 0) * 0.05
  );

  let distance = "measured";
  if (nextTrust > 0.58 && nextDensity > 0.56) {
    distance = "near";
  } else if (stimulus.controlPressure > 0.45 || stimulus.identityThreat > 0.2) {
    distance = "withdrawn";
  } else if (nextDensity < 0.28) {
    distance = "thin";
  }

  subjectiveMemory.relation_summary = {
    distance,
    trust: nextTrust,
    felt_density: nextDensity,
  };

  saveSubjectiveMemory(chatId, subjectiveMemory);
  return subjectiveMemory;
}

module.exports = {
  updateSubjectiveMemory,
};
