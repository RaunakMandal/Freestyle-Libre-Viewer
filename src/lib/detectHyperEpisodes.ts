import type { GlucoseReading } from "./parseGlucoseCsv";

export const NORMAL_RANGE = { min: 80, max: 180 } as const;

export interface HyperEpisode {
  startTime: Date;
  endTime: Date;
  startTimeLabel: string;
  endTimeLabel: string;
  peakTimeLabel: string;
  peakGlucose: number;
  maxIncreaseAbove180: number;
  durationMs: number;
  durationLabel: string;
  ongoing: boolean;
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function detectHyperEpisodes(
  readings: GlucoseReading[],
  upperLimit = NORMAL_RANGE.max,
): HyperEpisode[] {
  const episodes: HyperEpisode[] = [];
  let inEpisode = false;
  let startReading: GlucoseReading | null = null;
  let peakReading: GlucoseReading | null = null;

  for (const reading of readings) {
    if (!inEpisode && reading.glucose > upperLimit) {
      inEpisode = true;
      startReading = reading;
      peakReading = reading;
      continue;
    }

    if (!inEpisode || !startReading || !peakReading) continue;

    if (reading.glucose > peakReading.glucose) {
      peakReading = reading;
    }

    if (reading.glucose <= upperLimit) {
      const durationMs =
        reading.timestamp.getTime() - startReading.timestamp.getTime();

      episodes.push({
        startTime: startReading.timestamp,
        endTime: reading.timestamp,
        startTimeLabel: startReading.timeLabel,
        endTimeLabel: reading.timeLabel,
        peakTimeLabel: peakReading.timeLabel,
        peakGlucose: peakReading.glucose,
        maxIncreaseAbove180: peakReading.glucose - upperLimit,
        durationMs,
        durationLabel: formatDuration(durationMs),
        ongoing: false,
      });

      inEpisode = false;
      startReading = null;
      peakReading = null;
    }
  }

  if (inEpisode && startReading && peakReading) {
    const lastReading = readings[readings.length - 1];
    const durationMs =
      lastReading.timestamp.getTime() - startReading.timestamp.getTime();

    episodes.push({
      startTime: startReading.timestamp,
      endTime: lastReading.timestamp,
      startTimeLabel: startReading.timeLabel,
      endTimeLabel: lastReading.timeLabel,
      peakTimeLabel: peakReading.timeLabel,
      peakGlucose: peakReading.glucose,
      maxIncreaseAbove180: peakReading.glucose - upperLimit,
      durationMs,
      durationLabel: formatDuration(durationMs),
      ongoing: true,
    });
  }

  return episodes;
}
