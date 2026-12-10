/**
 * Turns the optional post scores into the three meter presentations.
 * The author sets progress_score and risk_score. Alarm-bell stories
 * (insiders leaving a lab and sounding the alarm) should already be
 * reflected in risk_score; the count is shown beside the reading.
 *
 * The clock's even-day baseline is 90 seconds to midnight. A day with
 * more progress than risk moves further from midnight, four seconds
 * per point. The hand never goes inside 15 seconds or beyond 10 minutes.
 */

export type Forecast = 'Sunny' | 'Partly cloudy' | 'Storm warning' | 'Severe';

export interface MeterReading {
  progress: number;
  risk: number;
  secondsToMidnight: number;
  /** -1 is fully hopeful, 1 is fully alarming. */
  tilt: number;
  /** 1 is calm, 10 is severe. */
  riskIndex: number;
  forecast: Forecast;
  alarmCount: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function readMeter(progress: number, risk: number, alarmCount = 0): MeterReading {
  const safeProgress = clamp(Math.round(progress), 0, 100);
  const safeRisk = clamp(Math.round(risk), 0, 100);
  const secondsToMidnight = clamp(Math.round(90 + (safeProgress - safeRisk) * 4), 15, 600);
  const net = safeProgress - safeRisk;
  const forecast: Forecast =
    net >= 25 ? 'Sunny' : net >= 5 ? 'Partly cloudy' : net >= -20 ? 'Storm warning' : 'Severe';
  const riskIndex = clamp(Math.round((safeRisk * 0.75 + (100 - safeProgress) * 0.25) / 10), 1, 10);
  return {
    progress: safeProgress,
    risk: safeRisk,
    secondsToMidnight,
    tilt: (safeRisk - safeProgress) / 100,
    riskIndex,
    forecast,
    alarmCount,
  };
}

export function clockLabel(seconds: number): string {
  return `${seconds} seconds to midnight`;
}
