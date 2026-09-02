export type SensorSupport = {
  motion: boolean;
  vibration: boolean;
};

export function getSensorSupport(): SensorSupport {
  if (typeof window === "undefined") {
    return { motion: false, vibration: false };
  }
  return {
    motion: "DeviceMotionEvent" in window,
    vibration: "vibrate" in navigator,
  };
}

/**
 * iOS 13+ gates devicemotion behind an explicit, gesture-triggered
 * permission prompt. Every other platform exposes the event with no
 * permission step, so `requestPermission` simply won't exist there.
 */
export async function requestMotionPermission(): Promise<boolean> {
  const maybeGated = DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<"granted" | "denied">;
  };

  if (typeof maybeGated.requestPermission !== "function") {
    return true;
  }

  const result = await maybeGated.requestPermission();
  return result === "granted";
}

function magnitude(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

/**
 * Buzzes the vibration motor and listens to the accelerometer while it
 * runs, then returns the RMS amplitude of the motion it picked up. An
 * object resting on the screen damps the vibration, so a heavier object
 * yields a lower amplitude than an empty phone.
 */
export function sampleVibrationAmplitude(durationMs = 700): Promise<number> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) {
      reject(new Error("Motion sensors aren't available on this device."));
      return;
    }

    const samples: number[] = [];
    let gravity: { x: number; y: number; z: number } | null = null;
    const smoothing = 0.8;

    const handleMotion = (event: DeviceMotionEvent) => {
      const gravityFree = event.acceleration;
      if (
        gravityFree &&
        gravityFree.x !== null &&
        gravityFree.y !== null &&
        gravityFree.z !== null
      ) {
        samples.push(magnitude(gravityFree.x, gravityFree.y, gravityFree.z));
        return;
      }

      const raw = event.accelerationIncludingGravity;
      if (!raw || raw.x === null || raw.y === null || raw.z === null) return;

      // No gravity-free reading on this device — high-pass filter it
      // ourselves by tracking a slow-moving estimate of gravity and
      // subtracting it out.
      if (!gravity) {
        gravity = { x: raw.x, y: raw.y, z: raw.z };
      } else {
        gravity.x = smoothing * gravity.x + (1 - smoothing) * raw.x;
        gravity.y = smoothing * gravity.y + (1 - smoothing) * raw.y;
        gravity.z = smoothing * gravity.z + (1 - smoothing) * raw.z;
      }

      samples.push(
        magnitude(raw.x - gravity.x, raw.y - gravity.y, raw.z - gravity.z),
      );
    };

    window.addEventListener("devicemotion", handleMotion);

    if ("vibrate" in navigator) {
      navigator.vibrate(durationMs);
    }

    setTimeout(() => {
      window.removeEventListener("devicemotion", handleMotion);

      // Drop the first slice of samples — that's the motor spinning up,
      // not steady-state vibration — before computing the RMS.
      const settleCutoff = Math.floor(samples.length * 0.2);
      const pool = samples.slice(settleCutoff);
      const usable = pool.length > 0 ? pool : samples;

      if (usable.length === 0) {
        reject(
          new Error(
            "No motion data was captured. Your device may not support this.",
          ),
        );
        return;
      }

      const meanSquare =
        usable.reduce((sum, value) => sum + value * value, 0) / usable.length;
      resolve(Math.sqrt(meanSquare));
    }, durationMs + 150);
  });
}
