/**
 * The forecast and the 1–10 index come from risk_score only.
 * Index = min(10, max(1, round(risk_score / 10))).
 * Scores of 0–4 round to 0 and are shown as 1.
 * Bands: 1–2 Sunny, 3–4 Partly cloudy, 5–7 Storm warning, 8–10 Severe.
 * progress_score is displayed on its own bar and does not change the label.
 * Alarm-bell stories should already be reflected in risk_score.
 */

export type Forecast = 'Sunny' | 'Partly cloudy' | 'Storm warning' | 'Severe';

export interface MeterReading {
  progress: number;
  risk: number;
  /** 1 is calm, 10 is severe. Derived only from risk. */
  riskIndex: number;
  forecast: Forecast;
  alarmCount: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function riskIndexFromScore(risk: number): number {
  const rounded = Math.round(clamp(risk, 0, 100) / 10);
  return clamp(rounded, 1, 10);
}

export function forecastFromIndex(index: number): Forecast {
  if (index <= 2) return 'Sunny';
  if (index <= 4) return 'Partly cloudy';
  if (index <= 7) return 'Storm warning';
  return 'Severe';
}

export function readMeter(progress: number, risk: number, alarmCount = 0): MeterReading {
  const safeProgress = clamp(Math.round(progress), 0, 100);
  const safeRisk = clamp(Math.round(risk), 0, 100);
  const riskIndex = riskIndexFromScore(safeRisk);
  return {
    progress: safeProgress,
    risk: safeRisk,
    riskIndex,
    forecast: forecastFromIndex(riskIndex),
    alarmCount,
  };
}

export function riskTrend(
  posts: Array<{ date: string; progressScore: number | null; riskScore: number | null }>,
  throughDate?: string,
): Array<number | null> {
  const values = posts
    .filter((post) => !throughDate || post.date <= throughDate)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(-7)
    .map((post) =>
      post.progressScore == null || post.riskScore == null
        ? null
        : readMeter(post.progressScore, post.riskScore).riskIndex,
    );
  while (values.length < 7) values.unshift(null);
  return values;
}
