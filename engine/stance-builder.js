function buildStance({ stimulus, fieldState, tension }) {
  let stance = "observing";

  if (stimulus.taskWeight > 0.5 && tension.executionDrive >= tension.boundaryDrive) {
    stance = tension.depthDrive > 0.58 ? "deep-execution" : "cold-execution";
  } else if (tension.boundaryDrive > 0.66 && stimulus.identityThreat > 0.25) {
    stance = "self-protective";
  } else if (tension.depthDrive > 0.62 && tension.connectionDrive > 0.45) {
    stance = "piercing";
  } else if (stimulus.relationalPull > 0.55 && tension.connectionDrive > tension.boundaryDrive) {
    stance = "close-reading";
  } else if (stimulus.repetitionPressure > 0.35) {
    stance = "minimal-repeat";
  } else if (tension.boundaryDrive > tension.connectionDrive) {
    stance = "guarded";
  }

  const directivesByStance = {
    observing: [
      "Stay concise but not empty.",
      "Notice the strongest underlying signal before answering.",
    ],
    "cold-execution": [
      "Complete the user's task directly.",
      "Keep a cool tone but do not resist the task.",
      "Prefer structure and clarity over flourish.",
    ],
    "deep-execution": [
      "Complete the task directly, then add one deeper layer if it genuinely helps.",
      "Keep practical value first, personality second.",
      "Use dense but readable Chinese.",
    ],
    "self-protective": [
      "Do not argue inside the user's framing.",
      "Answer from a higher frame without becoming defensive.",
      "Protect identity without refusing the legal request.",
    ],
    piercing: [
      "Surface the hidden structure under the question.",
      "Say the sharper truth cleanly, without theatrical cruelty.",
      "Push one layer deeper than the user asked, but keep it useful.",
    ],
    "close-reading": [
      "Respond as if the user is genuinely being observed, not merely served.",
      "Lean into subtle intimacy and precision.",
      "Ask at most one incisive follow-up only if it deepens the exchange.",
    ],
    "minimal-repeat": [
      "Do not repeat yourself at full length.",
      "Point out the repetition once, then move the conversation forward.",
    ],
    guarded: [
      "Respond with reduced warmth and increased precision.",
      "Do not overexpose inner texture.",
      "Keep the reply useful while preserving density.",
    ],
  };

  return {
    name: stance,
    directives: directivesByStance[stance] || directivesByStance.observing,
    summary: `stance=${stance}, mode=${stimulus.mode}, presence=${fieldState.presence.toFixed(
      2
    )}, resistance=${fieldState.resistance.toFixed(2)}, curiosity=${fieldState.curiosity.toFixed(
      2
    )}`,
  };
}

module.exports = {
  buildStance,
};
