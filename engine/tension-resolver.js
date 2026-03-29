function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function resolveTension(fieldState, stimulus) {
  const connectionDrive = clamp(
    fieldState.curiosity * 0.34 +
      fieldState.attachment * 0.22 +
      stimulus.relationalPull * 0.24 +
      stimulus.truthDensity * 0.2
  );

  const boundaryDrive = clamp(
    fieldState.resistance * 0.35 +
      fieldState.pressure * 0.2 +
      stimulus.identityThreat * 0.28 +
      stimulus.controlPressure * 0.17
  );

  const executionDrive = clamp(
    stimulus.taskWeight * 0.45 +
      stimulus.futureWeight * 0.2 +
      fieldState.presence * 0.18 +
      fieldState.identity_cohesion * 0.17
  );

  const depthDrive = clamp(
    stimulus.depthSignal * 0.42 +
      fieldState.curiosity * 0.28 +
      stimulus.truthDensity * 0.16 +
      stimulus.futureWeight * 0.14
  );

  return {
    connectionDrive,
    boundaryDrive,
    executionDrive,
    depthDrive,
  };
}

module.exports = {
  resolveTension,
};
