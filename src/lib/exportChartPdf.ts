import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

interface ExportChartPdfOptions {
  element: HTMLElement;
  filename: string;
  title: string;
  subtitle?: string;
  stats?: {
    min: number;
    max: number;
    avg: number;
  };
}

export async function exportChartPdf({
  element,
  filename,
  title,
  subtitle,
  stats,
}: ExportChartPdfOptions): Promise<void> {
  const canvas = await html2canvas(element, {
    backgroundColor: "#ffffff",
    scale: 2,
    useCORS: true,
  });

  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text(title, margin, y);
  y += 24;

  if (subtitle) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(100);
    pdf.text(subtitle, margin, y);
    y += 18;
    pdf.setTextColor(0);
  }

  if (stats) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(
      `Min: ${stats.min} mg/dL   Avg: ${stats.avg} mg/dL   Max: ${stats.max} mg/dL`,
      margin,
      y,
    );
    y += 20;
  }

  const imageData = canvas.toDataURL("image/png");
  const availableWidth = pageWidth - margin * 2;
  const availableHeight = pageHeight - y - margin;
  const imageAspect = canvas.width / canvas.height;
  let imageWidth = availableWidth;
  let imageHeight = imageWidth / imageAspect;

  if (imageHeight > availableHeight) {
    imageHeight = availableHeight;
    imageWidth = imageHeight * imageAspect;
  }

  pdf.addImage(imageData, "PNG", margin, y, imageWidth, imageHeight);
  pdf.save(filename);
}
