export type GlucoseRecordType = "historic" | "scan";

export interface GlucoseReading {
  timestamp: Date;
  timeLabel: string;
  glucose: number;
  recordType: GlucoseRecordType;
}

const RECORD_TYPE = {
  historic: 0,
  scan: 1,
} as const;

function parseTimestamp(value: string): Date | null {
  const match = value
    .trim()
    .match(/^(\d{2})-(\d{2})-(\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!match) return null;

  const [, day, month, year, hour, minute, meridiem] = match;
  let hours = Number(hour) % 12;
  if (meridiem === "PM") hours += 12;

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    hours,
    Number(minute),
  );
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function parseGlucoseCsv(csv: string): GlucoseReading[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 3) return [];

  const readings: GlucoseReading[] = [];

  for (const line of lines.slice(2)) {
    const columns = line.split(",");
    if (columns.length < 6) continue;

    const recordType = Number(columns[3]);
    const timestamp = parseTimestamp(columns[2]);
    if (!timestamp) continue;

    if (recordType === RECORD_TYPE.historic) {
      const glucose = Number(columns[4]);
      if (!Number.isFinite(glucose)) continue;
      readings.push({
        timestamp,
        timeLabel: formatTime(timestamp),
        glucose,
        recordType: "historic",
      });
      continue;
    }

    if (recordType === RECORD_TYPE.scan) {
      const glucose = Number(columns[5]);
      if (!Number.isFinite(glucose)) continue;
      readings.push({
        timestamp,
        timeLabel: formatTime(timestamp),
        glucose,
        recordType: "scan",
      });
    }
  }

  return readings.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}
