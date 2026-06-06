import { useMemo, useRef, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { detectHyperEpisodes, NORMAL_RANGE } from "./lib/detectHyperEpisodes";
import { exportChartPdf } from "./lib/exportChartPdf";
import type { GlucoseReading } from "./lib/parseGlucoseCsv";
import {
  parseValidatedGlucoseCsv,
  validateCsvFile,
} from "./lib/validateGlucoseCsv";
import "./App.css";

function App() {
  const chartRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const hyperEpisodes = useMemo(
    () => detectHyperEpisodes(readings),
    [readings],
  );

  const chartData = useMemo(
    () =>
      readings.map((reading) => ({
        time: reading.timeLabel,
        historic:
          reading.recordType === "historic" ? reading.glucose : undefined,
        scan: reading.recordType === "scan" ? reading.glucose : undefined,
      })),
    [readings],
  );

  const stats = useMemo(() => {
    if (readings.length === 0) return null;
    const values = readings.map((reading) => reading.glucose);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: Math.round(
        values.reduce((sum, value) => sum + value, 0) / values.length,
      ),
    };
  }, [readings]);

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const fileError = validateCsvFile(file);
    if (fileError) {
      setUploadError(fileError);
      return;
    }

    try {
      const text = await file.text();
      const result = parseValidatedGlucoseCsv(text);

      if ("error" in result) {
        setUploadError(result.error);
        return;
      }

      setReadings(result.readings);
      setFileName(file.name);
      setUploadError(null);
    } catch {
      setUploadError("Could not read the file. Please try again.");
    }
  }

  async function handleExportPdf() {
    if (
      !chartRef.current ||
      isExporting ||
      readings.length === 0 ||
      !fileName
    ) {
      return;
    }

    setIsExporting(true);
    try {
      const pdfBaseName = fileName.replace(/\.csv$/i, "");
      await exportChartPdf({
        element: chartRef.current,
        filename: `${pdfBaseName}-chart.pdf`,
        title: "Glucose over time",
        subtitle: `Glucose readings from ${fileName}`,
        stats: stats ?? undefined,
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="viewer">
      <header className="viewer-header">
        <div className="header-top">
          <h1>Freestyle Libre Viewer</h1>
          <a
            href="https://www.libreview.com/glucosereports"
            target="_blank"
            rel="noopener noreferrer"
            className="generate-button"
          >
            Generate
          </a>
        </div>
        <p className="viewer-subtitle">
          Upload a FreeStyle Libre glucose CSV to view readings in real time.
        </p>

        <div className="upload-panel">
          <input
            id="csv-upload"
            type="file"
            accept=".csv,text/csv"
            className="upload-input"
            onChange={handleFileUpload}
          />
          <label htmlFor="csv-upload" className="upload-button">
            Upload CSV
          </label>
          <div className="upload-meta">
            <span
              className={`upload-filename${fileName ? "" : " upload-filename-empty"}`}
            >
              {fileName ?? "No file selected"}
            </span>
            {readings.length > 0 && !uploadError && (
              <span className="upload-success">
                {readings.length} readings loaded
              </span>
            )}
          </div>
        </div>

        {uploadError && <p className="upload-error">{uploadError}</p>}

        {stats && (
          <div className="stats">
            <span>Min: {stats.min} mg/dL</span>
            <span>Avg: {stats.avg} mg/dL</span>
            <span>Max: {stats.max} mg/dL</span>
          </div>
        )}
      </header>

      {readings.length === 0 ? (
        <section className="panel empty-state">
          <p>
            Upload a valid FreeStyle Libre glucose CSV to see the chart and
            table.
          </p>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="panel-header">
              <h2>Glucose over time</h2>
              <button
                type="button"
                className="export-button"
                onClick={handleExportPdf}
                disabled={isExporting}
              >
                {isExporting ? "Exporting..." : "Export PDF"}
              </button>
            </div>
            <p className="range-note">
              Normal range: {NORMAL_RANGE.min}–{NORMAL_RANGE.max} mg/dL
            </p>
            <div className="chart-container" ref={chartRef}>
              <ResponsiveContainer width="100%" height={380}>
                <LineChart
                  data={chartData}
                  margin={{ top: 36, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <ReferenceArea
                    y1={NORMAL_RANGE.min}
                    y2={NORMAL_RANGE.max}
                    fill="#22c55e"
                    fillOpacity={0.08}
                    label={{
                      value: "Normal range",
                      position: "insideTopLeft",
                      fill: "#16a34a",
                      fontSize: 11,
                    }}
                  />
                  {hyperEpisodes.map((episode) => (
                    <ReferenceArea
                      key={`${episode.startTimeLabel}-${episode.endTimeLabel}`}
                      x1={episode.startTimeLabel}
                      x2={episode.endTimeLabel}
                      fill="#ef4444"
                      fillOpacity={0.12}
                    />
                  ))}
                  <ReferenceLine
                    y={NORMAL_RANGE.max}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: `${NORMAL_RANGE.max}`,
                      position: "right",
                      fill: "#ef4444",
                      fontSize: 11,
                    }}
                  />
                  <ReferenceLine
                    y={NORMAL_RANGE.min}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{
                      value: `${NORMAL_RANGE.min}`,
                      position: "right",
                      fill: "#f59e0b",
                      fontSize: 11,
                    }}
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: "var(--text)", fontSize: 12 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fill: "var(--text)", fontSize: 12 }}
                    label={{
                      value: "mg/dL",
                      angle: -90,
                      position: "insideLeft",
                      fill: "var(--text)",
                    }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      color: "var(--text-h)",
                    }}
                    formatter={(value) =>
                      typeof value === "number" ? [`${value} mg/dL`] : ["—"]
                    }
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="historic"
                    name="Historic"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="scan"
                    name="Scan"
                    stroke="#22c55e"
                    strokeWidth={0}
                    dot={{ r: 5, fill: "#22c55e" }}
                    connectNulls={false}
                  />
                  {hyperEpisodes.map((episode, index) => (
                    <ReferenceDot
                      key={`peak-${episode.peakTimeLabel}`}
                      x={episode.peakTimeLabel}
                      y={episode.peakGlucose}
                      r={6}
                      fill="#ef4444"
                      stroke="#ffffff"
                      strokeWidth={2}
                      label={{
                        value: `+${episode.maxIncreaseAbove180} mg/dL · ${episode.durationLabel}`,
                        position: index % 2 === 0 ? "top" : "bottom",
                        fill: "#ef4444",
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {hyperEpisodes.length > 0 && (
              <div className="episode-list">
                {hyperEpisodes.map((episode) => (
                  <div
                    key={`${episode.startTimeLabel}-${episode.endTimeLabel}`}
                    className="episode-card"
                  >
                    <strong>
                      Above {NORMAL_RANGE.max} mg/dL
                      {episode.ongoing ? " (ongoing)" : ""}
                    </strong>
                    <span>
                      {episode.startTimeLabel} → {episode.endTimeLabel}
                    </span>
                    <span>Time to return: {episode.durationLabel}</span>
                    <span>
                      Peak: {episode.peakGlucose} mg/dL (+
                      {episode.maxIncreaseAbove180} above {NORMAL_RANGE.max})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <h2>Readings by time</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Glucose (mg/dL)</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((reading) => (
                    <tr
                      key={`${reading.recordType}-${reading.timestamp.toISOString()}`}
                    >
                      <td>{reading.timeLabel}</td>
                      <td>
                        <span className={`badge badge-${reading.recordType}`}>
                          {reading.recordType}
                        </span>
                      </td>
                      <td className="glucose-value">{reading.glucose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default App;
