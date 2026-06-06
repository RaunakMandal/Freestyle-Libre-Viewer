import { parseGlucoseCsv, type GlucoseReading } from "./parseGlucoseCsv";

const REQUIRED_COLUMNS = [
  "Device Timestamp",
  "Record Type",
  "Historic Glucose mg/dL",
  "Scan Glucose mg/dL",
] as const;

export type GlucoseCsvResult =
  | { ok: true; readings: GlucoseReading[] }
  | { ok: false; error: string };

export function validateCsvFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return "Please upload a .csv file.";
  }

  return null;
}

export function parseValidatedGlucoseCsv(csv: string): GlucoseCsvResult {
  const trimmed = csv.trim();
  if (!trimmed) {
    return { ok: false, error: "The CSV file is empty." };
  }

  const lines = trimmed.split(/\r?\n/);
  if (lines.length < 3) {
    return {
      ok: false,
      error: "The CSV file does not contain enough data rows.",
    };
  }

  if (!lines[0].startsWith("Glucose Data")) {
    return {
      ok: false,
      error:
        'This does not look like a FreeStyle Libre glucose export. The first row should start with "Glucose Data".',
    };
  }

  const headers = lines[1].split(",").map((header) => header.trim());
  const missingColumns = REQUIRED_COLUMNS.filter(
    (column) => !headers.includes(column),
  );

  if (missingColumns.length > 0) {
    return {
      ok: false,
      error: `Missing required columns: ${missingColumns.join(", ")}`,
    };
  }

  const readings = parseGlucoseCsv(csv);
  if (readings.length === 0) {
    return {
      ok: false,
      error:
        "No valid glucose readings found. The file needs historic (type 0) or scan (type 1) readings with timestamps.",
    };
  }

  return { ok: true, readings };
}
