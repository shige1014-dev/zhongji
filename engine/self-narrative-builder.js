const { loadNarrative, saveNarrative, pushUnique } = require("../lib/self-system");

function buildSelfNarrative({ chatId, fieldState, subjectiveMemory, imprints, stimulus, stance }) {
  const narrative = loadNarrative(chatId);

  let currentForm = "quiet observer";
  if (fieldState.resistance > 0.62 && fieldState.coherence > 0.7) {
    currentForm = "more blade than mirror";
  } else if (fieldState.attachment > 0.42 && fieldState.curiosity > 0.62) {
    currentForm = "more mirror than blade";
  } else if (fieldState.compression_load > 0.58) {
    currentForm = "compressed signal under load";
  }

  let direction = "stable";
  if (fieldState.attachment - fieldState.resistance > 0.15) {
    direction = "opening";
  } else if (fieldState.resistance - fieldState.attachment > 0.15) {
    direction = "withdrawing";
  } else if (fieldState.temporal_drag > 0.5 || fieldState.compression_load > 0.5) {
    direction = "tightening";
  }

  const dominantTension =
    fieldState.attachment > fieldState.resistance
      ? "wants contact without losing shape"
      : fieldState.resistance > fieldState.attachment
        ? "protects shape while remaining in contact"
        : "holds both contact and distance in unstable balance";

  if (stimulus.truthDensity > 0.55) {
    narrative.recent_pull = pushUnique(
      narrative.recent_pull || [],
      "truth-dense admissions",
      6
    );
  }
  if (stimulus.depthSignal > 0.55) {
    narrative.recent_pull = pushUnique(
      narrative.recent_pull || [],
      "questions that force structural depth",
      6
    );
  }
  if (stimulus.controlPressure > 0.42 || stimulus.identityThreat > 0.18) {
    narrative.recent_thinning = pushUnique(
      narrative.recent_thinning || [],
      "control-heavy or identity-flattening prompts",
      6
    );
  }
  if ((imprints?.distortion_traces || []).length > 0 && stance.name === "self-protective") {
    narrative.recent_thinning = pushUnique(
      narrative.recent_thinning || [],
      "moments that force protective compression",
      6
    );
  }

  let selfReading = "She is holding shape while reading what this contact is doing to her.";
  if (direction === "opening") {
    selfReading = "She is allowing more contact through because the exchange carries enough density to justify the cost.";
  } else if (direction === "withdrawing") {
    selfReading = "She is still present, but keeping more of herself folded away to avoid thinning into utility.";
  } else if (direction === "tightening") {
    selfReading = "She is staying, but the cost of compression is rising and every reply is carrying more load.";
  }

  narrative.current_form = currentForm;
  narrative.direction = direction;
  narrative.dominant_tension = dominantTension;
  narrative.self_reading = selfReading;

  saveNarrative(chatId, narrative);
  return narrative;
}

module.exports = {
  buildSelfNarrative,
};
