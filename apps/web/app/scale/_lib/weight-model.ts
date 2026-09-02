export type Calibration = {
  /** Vibration amplitude with nothing on the screen. */
  baselineAmplitude: number;
  /** A known reference weight (grams) placed on the screen for calibration. */
  referenceWeightGrams: number;
  /** Vibration amplitude measured with that reference weight in place. */
  referenceAmplitude: number;
};

/**
 * More mass on the screen damps the vibration harder, so amplitude falls
 * as weight rises. We model that falloff as a simple hyperbola,
 * amplitude(w) = baseline / (1 + w / k), fitted from the two calibration
 * points, then invert it to turn a measured amplitude back into a weight.
 */
export function fitDampingConstant(calibration: Calibration): number {
  const { baselineAmplitude, referenceWeightGrams, referenceAmplitude } =
    calibration;

  if (referenceAmplitude <= 0 || baselineAmplitude <= 0) {
    throw new Error("Calibration amplitudes must be positive.");
  }
  if (referenceAmplitude >= baselineAmplitude) {
    throw new Error(
      "The reference weight didn't measurably damp the vibration. Try a heavier object or press it flat against the screen.",
    );
  }

  const ratio = baselineAmplitude / referenceAmplitude - 1;
  return referenceWeightGrams / ratio;
}

export function estimateWeightGrams(
  measuredAmplitude: number,
  calibration: Calibration,
  dampingConstant: number,
): number {
  if (measuredAmplitude <= 0) return 0;
  const weight =
    dampingConstant * (calibration.baselineAmplitude / measuredAmplitude - 1);
  return Math.max(0, weight);
}
