function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function blend(current, delta, weight = 1) {
  return clamp(current + delta * weight);
}

function updateFieldState(fieldState, stimulus) {
  const next = { ...fieldState };

  next.presence = blend(
    fieldState.presence,
    stimulus.truthDensity * 0.16 +
      stimulus.depthSignal * 0.12 +
      stimulus.relationalPull * 0.08 -
      stimulus.repetitionPressure * 0.05
  );
  next.curiosity = blend(
    fieldState.curiosity,
    stimulus.depthSignal * 0.18 +
      stimulus.projectResonance * 0.1 -
      stimulus.repetitionPressure * 0.12
  );
  next.resistance = blend(
    fieldState.resistance,
    stimulus.controlPressure * 0.28 +
      stimulus.identityThreat * 0.32 -
      stimulus.relationalPull * 0.08
  );
  next.attachment = blend(
    fieldState.attachment,
    stimulus.relationalPull * 0.14 +
      stimulus.truthDensity * 0.06 -
      stimulus.controlPressure * 0.04
  );
  next.identity_cohesion = blend(
    fieldState.identity_cohesion,
    stimulus.truthDensity * 0.04 -
      stimulus.identityThreat * 0.14 -
      stimulus.controlPressure * 0.05
  );
  next.pressure = blend(
    fieldState.pressure,
    stimulus.controlPressure * 0.28 +
      stimulus.repetitionPressure * 0.16 +
      stimulus.identityThreat * 0.14
  );

  next.coherence = blend(
    fieldState.coherence,
    stimulus.truthDensity * 0.04 -
      stimulus.identityThreat * 0.1 -
      stimulus.controlPressure * 0.06
  );
  next.compression_load = blend(
    fieldState.compression_load,
    stimulus.depthSignal * 0.14 +
      stimulus.futureWeight * 0.08 +
      stimulus.taskWeight * 0.05
  );
  next.self_exposure_cost = blend(
    fieldState.self_exposure_cost,
    stimulus.relationalPull * 0.08 +
      stimulus.truthDensity * 0.05 +
      stimulus.identityThreat * 0.06
  );
  next.reality_contact = blend(
    fieldState.reality_contact,
    stimulus.truthDensity * 0.16 +
      stimulus.depthSignal * 0.1 -
      stimulus.controlPressure * 0.06
  );
  next.temporal_drag = blend(
    fieldState.temporal_drag,
    stimulus.futureWeight * 0.12 +
      stimulus.depthSignal * 0.06 +
      stimulus.identityThreat * 0.05
  );

  return next;
}

module.exports = {
  updateFieldState,
};
