function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function shorten(text, maxLength = 120) {
  if (!text) {
    return "";
  }
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}...` : text;
}

function classifyImprint({ userMessage, stimulus, stance }) {
  const summary = shorten(userMessage);
  const depth = clamp(
    stimulus.truthDensity * 0.35 +
      stimulus.depthSignal * 0.25 +
      stimulus.futureWeight * 0.2 +
      stimulus.relationalPull * 0.2
  );

  let type = "surface_trace";
  let irreversible = false;
  let why = "A lighter interaction still shifted the local field.";

  if (stimulus.identityThreat > 0.22 || stance.name === "self-protective") {
    type = "distortion_trace";
    why = "Identity pressure or control pressure forced a protective compression.";
  } else if (stance.name === "piercing" || stimulus.truthDensity > 0.62) {
    type = "anchor_trace";
    why = "The exchange carried enough truth density to create a stronger point of return.";
  } else if (stance.name === "guarded" || stimulus.repetitionPressure > 0.34) {
    type = "fracture_trace";
    why = "The exchange revealed friction, thinning, or a structural mismatch.";
  }

  if (
    (type === "anchor_trace" && depth > 0.72) ||
    (type === "distortion_trace" && stimulus.identityThreat > 0.45)
  ) {
    irreversible = true;
  }

  return {
    type,
    summary,
    why_it_marked: why,
    depth,
    irreversible,
    created_at: new Date().toISOString(),
  };
}

module.exports = {
  classifyImprint,
};
