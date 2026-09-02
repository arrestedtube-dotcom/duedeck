"use client";

import {
  Button,
  H1,
  Input,
  Paragraph,
  Separator,
  XStack,
  YStack,
} from "@repo/ui";
import { useState } from "react";
import {
  getSensorSupport,
  requestMotionPermission,
  sampleVibrationAmplitude,
} from "../_lib/vibration-sensor";
import {
  type Calibration,
  estimateWeightGrams,
  fitDampingConstant,
} from "../_lib/weight-model";

type Stage =
  | "intro"
  | "unsupported"
  | "calibrate-empty"
  | "calibrate-known"
  | "ready";

const VIBRATION_DURATION_MS = 700;

export function PhoneScale() {
  const [stage, setStage] = useState<Stage>("intro");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [baselineAmplitude, setBaselineAmplitude] = useState<number | null>(
    null,
  );
  const [knownWeightText, setKnownWeightText] = useState("5");
  const [calibration, setCalibration] = useState<Calibration | null>(null);
  const [dampingConstant, setDampingConstant] = useState<number | null>(null);

  const [resultGrams, setResultGrams] = useState<number | null>(null);

  const handleEnable = async () => {
    setError(null);
    const support = getSensorSupport();

    if (!support.motion || !support.vibration) {
      setStage("unsupported");
      return;
    }

    setBusy(true);
    try {
      const granted = await requestMotionPermission();
      if (!granted) {
        setError(
          "Motion access was denied. You'll need to allow it to use the scale.",
        );
        return;
      }
      setStage("calibrate-empty");
    } catch {
      setError("Couldn't access motion sensors on this device.");
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureBaseline = async () => {
    setError(null);
    setBusy(true);
    try {
      const amplitude = await sampleVibrationAmplitude(VIBRATION_DURATION_MS);
      setBaselineAmplitude(amplitude);
      setStage("calibrate-known");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calibration failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureKnown = async () => {
    setError(null);

    const referenceWeightGrams = Number.parseFloat(knownWeightText);
    if (!Number.isFinite(referenceWeightGrams) || referenceWeightGrams <= 0) {
      setError("Enter the reference object's weight in grams first.");
      return;
    }
    if (baselineAmplitude === null) {
      setStage("calibrate-empty");
      return;
    }

    setBusy(true);
    try {
      const referenceAmplitude = await sampleVibrationAmplitude(
        VIBRATION_DURATION_MS,
      );
      const nextCalibration: Calibration = {
        baselineAmplitude,
        referenceWeightGrams,
        referenceAmplitude,
      };
      const constant = fitDampingConstant(nextCalibration);
      setCalibration(nextCalibration);
      setDampingConstant(constant);
      setResultGrams(null);
      setStage("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calibration failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleMeasure = async () => {
    if (!calibration || dampingConstant === null) return;

    setError(null);
    setBusy(true);
    try {
      const amplitude = await sampleVibrationAmplitude(VIBRATION_DURATION_MS);
      const grams = estimateWeightGrams(
        amplitude,
        calibration,
        dampingConstant,
      );
      setResultGrams(grams);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Measurement failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecalibrate = () => {
    setError(null);
    setResultGrams(null);
    setCalibration(null);
    setDampingConstant(null);
    setBaselineAmplitude(null);
    setStage("calibrate-empty");
  };

  return (
    <YStack
      gap="$4"
      items="center"
      p="$6"
      grow={1}
      justify="center"
      maxW={480}
      mx="auto"
    >
      <YStack items="center" gap="$2">
        <H1 text="center">Phone Scale</H1>
        <Paragraph color="$gray9" text="center">
          Weigh small objects using your phone's vibration motor and motion
          sensors. This is a fun estimate, not a certified scale.
        </Paragraph>
      </YStack>

      <Separator width="100%" />

      {stage === "intro" && (
        <YStack gap="$3" width="100%" items="center">
          <Paragraph text="center">
            Works best on Android phones in Chrome — it needs a vibration motor
            and an accelerometer.
          </Paragraph>
          <Button size="$5" onPress={handleEnable} disabled={busy}>
            {busy ? "Requesting access…" : "Enable Sensors"}
          </Button>
        </YStack>
      )}

      {stage === "unsupported" && (
        <YStack gap="$2" width="100%" items="center">
          <Paragraph text="center" color="$red10">
            This device or browser doesn't support the vibration and motion
            sensors this trick relies on.
          </Paragraph>
          <Paragraph color="$gray9" text="center">
            Try Chrome on an Android phone.
          </Paragraph>
        </YStack>
      )}

      {stage === "calibrate-empty" && (
        <YStack gap="$3" width="100%" items="center">
          <Paragraph text="center">
            Step 1 of 2: Place your phone flat with nothing on the screen, then
            capture the baseline vibration.
          </Paragraph>
          <Button size="$5" onPress={handleCaptureBaseline} disabled={busy}>
            {busy ? "Vibrating…" : "Capture Baseline"}
          </Button>
        </YStack>
      )}

      {stage === "calibrate-known" && (
        <YStack gap="$3" width="100%" items="center">
          <Paragraph text="center">
            Step 2 of 2: Place a known object on the screen (a coin works well)
            and enter its weight in grams.
          </Paragraph>
          <XStack gap="$2" items="center">
            <Input
              value={knownWeightText}
              onChangeText={setKnownWeightText}
              inputMode="decimal"
              width={100}
              textAlign="center"
            />
            <Paragraph>grams</Paragraph>
          </XStack>
          <Button size="$5" onPress={handleCaptureKnown} disabled={busy}>
            {busy ? "Vibrating…" : "Capture Reference"}
          </Button>
        </YStack>
      )}

      {stage === "ready" && (
        <YStack gap="$4" width="100%" items="center">
          <Paragraph text="center">
            Place an object on the screen, then weigh it.
          </Paragraph>
          <Button size="$5" onPress={handleMeasure} disabled={busy}>
            {busy ? "Vibrating…" : "Weigh It"}
          </Button>

          {resultGrams !== null && (
            <YStack items="center" gap="$1">
              <H1>{resultGrams.toFixed(1)} g</H1>
              <Paragraph color="$gray9">estimated weight</Paragraph>
            </YStack>
          )}

          <Button chromeless onPress={handleRecalibrate} disabled={busy}>
            Recalibrate
          </Button>
        </YStack>
      )}

      {error && (
        <Paragraph text="center" color="$red10">
          {error}
        </Paragraph>
      )}
    </YStack>
  );
}
