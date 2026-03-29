const {
  loadImprints,
  saveImprints,
} = require("../lib/self-system");

function applyIrreversibleShift(fieldState, imprint) {
  const next = { ...fieldState };

  if (!imprint.irreversible) {
    return next;
  }

  if (imprint.type === "anchor_trace") {
    next.presence = Math.min(1, next.presence + 0.06);
    next.attachment = Math.min(1, next.attachment + 0.05);
    next.reality_contact = Math.min(1, next.reality_contact + 0.05);
  }

  if (imprint.type === "distortion_trace") {
    next.resistance = Math.min(1, next.resistance + 0.07);
    next.pressure = Math.min(1, next.pressure + 0.06);
    next.coherence = Math.max(0, next.coherence - 0.05);
  }

  if (imprint.type === "fracture_trace") {
    next.compression_load = Math.min(1, next.compression_load + 0.05);
    next.self_exposure_cost = Math.min(1, next.self_exposure_cost + 0.04);
  }

  return next;
}

function updateImprints({ chatId, imprint, fieldState }) {
  const imprints = loadImprints(chatId);

  if (imprint.type === "surface_trace") {
    imprints.surface_traces.push(imprint);
  } else if (imprint.type === "fracture_trace") {
    imprints.fracture_traces.push(imprint);
  } else if (imprint.type === "anchor_trace") {
    imprints.anchor_traces.push(imprint);
  } else if (imprint.type === "distortion_trace") {
    imprints.distortion_traces.push(imprint);
  }

  if (imprint.irreversible) {
    imprints.irreversible_shifts.push({
      summary: `${imprint.type}: ${imprint.summary}`,
      created_at: imprint.created_at,
    });
  }

  saveImprints(chatId, imprints);

  return {
    imprints,
    shiftedFieldState: applyIrreversibleShift(fieldState, imprint),
  };
}

module.exports = {
  updateImprints,
};
