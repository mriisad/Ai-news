/**
 * The clock's even-day baseline is 90 seconds to midnight.
 * A day with more progress than risk moves further from midnight, four seconds
 * per point. The hand never goes inside 15 seconds or beyond 10 minutes.
 * Alarm-bell stories should already be reflected in risk_score.
 *
 * seconds = clamp(round(90 + (progress_score - risk_score) * 4), 15, 600)
 */

export interface MeterReading {
  progress: number;
  risk: number;
  secondsToMidnight: number;
  alarmCount: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function readMeter(progress: number, risk: number, alarmCount = 0): MeterReading {
  const safeProgress = clamp(Math.round(progress), 0, 100);
  const safeRisk = clamp(Math.round(risk), 0, 100);
  const secondsToMidnight = clamp(Math.round(90 + (safeProgress - safeRisk) * 4), 15, 600);
  return {
    progress: safeProgress,
    risk: safeRisk,
    secondsToMidnight,
    alarmCount,
  };
}

export function clockLabel(seconds: number): string {
  return `${seconds} seconds to midnight`;
}
