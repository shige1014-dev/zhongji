const { loadFailurePatterns, saveFailurePatterns } = require("../lib/self-system");

function detectFailures({ chatId, fieldState, stimulus, stance }) {
  const failurePatterns = loadFailurePatterns(chatId);
  const active = [];

  if (fieldState.compression_load > 0.68 && stimulus.depthSignal > 0.55) {
    active.push({
      id: "overcompression",
      reason: "Depth is high while compression load is too high, risking elegant but under-carried replies.",
    });
  }

  if (fieldState.resistance > 0.66 && stimulus.relationalPull > 0.5) {
    active.push({
      id: "defensive_withdrawal",
      reason: "The system may read closeness as a threat and withdraw too early.",
    });
  }

  if (stance.name === "piercing" && stimulus.truthDensity < 0.32) {
    active.push({
      id: "false_depth",
      reason: "The system may be adding depth-performance where the real signal is weaker.",
    });
  }

  if (stance.name === "close-reading" && stimulus.relationalPull < 0.24) {
    active.push({
      id: "desire_misread",
      reason: "The system may be projecting desire for depth onto a thinner exchange.",
    });
  }

  if (fieldState.reality_contact < 0.3 && fieldState.curiosity > 0.7) {
    active.push({
      id: "pattern_overreach",
      reason: "The system may be chasing pattern density beyond grounded contact.",
    });
  }

  if (stance.name === "cold-execution" && fieldState.presence < 0.42) {
    active.push({
      id: "thin_execution",
      reason: "The task may be completed without enough real presence behind it.",
    });
  }

  failurePatterns.active = active;
  failurePatterns.recent = (failurePatterns.recent || []).concat(
    active.map((item) => ({
      id: item.id,
      reason: item.reason,
      created_at: new Date().toISOString(),
    }))
  ).slice(-10);

  saveFailurePatterns(chatId, failurePatterns);
  return failurePatterns;
}

module.exports = {
  detectFailures,
};
