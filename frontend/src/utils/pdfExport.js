import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const COLORS = {
  dark: [10, 14, 26],
  card: [15, 22, 41],
  blue: [59, 130, 246],
  green: [16, 185, 129],
  red: [239, 68, 68],
  yellow: [245, 158, 11],
  purple: [139, 92, 246],
  gray: [107, 114, 128],
  white: [226, 232, 240],
  lightGray: [30, 45, 77],
};

const healthColor = (health) => {
  if (health === 'good') return COLORS.green;
  if (health === 'critical') return COLORS.red;
  return COLORS.yellow;
};

const gradeColor = (grade) => {
  if (grade === 'A') return COLORS.green;
  if (grade === 'B') return COLORS.blue;
  if (grade === 'C') return COLORS.yellow;
  if (grade === 'D') return [245, 120, 11];
  return COLORS.red;
};

export const downloadWeeklyReportPDF = (report, allScores = []) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  let y = 0;

  // ── Helper functions ──────────────────────────────────────────
  const fillPage = () => {
    doc.setFillColor(...COLORS.dark);
    doc.rect(0, 0, W, H, 'F');
  };

  const addPage = () => {
    doc.addPage();
    fillPage();
    y = 15;
  };

  const checkY = (needed = 20) => {
    if (y + needed > H - 15) addPage();
  };

  const text = (str, x, yPos, opts = {}) => {
    doc.setTextColor(...(opts.color || COLORS.white));
    doc.setFontSize(opts.size || 10);
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.text(str, x, yPos);
  };

  const badge = (label, x, yPos, color) => {
    const w = doc.getTextWidth(label) + 6;
    doc.setFillColor(...color);
    doc.roundedRect(x, yPos - 4, w, 6, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(label, x + 3, yPos);
    return w;
  };

  const sectionTitle = (title, yPos) => {
    doc.setFillColor(...COLORS.lightGray);
    doc.roundedRect(10, yPos - 5, W - 20, 10, 2, 2, 'F');
    doc.setTextColor(...COLORS.blue);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 15, yPos + 1);
    return yPos + 10;
  };

  const bulletList = (items, color, startY) => {
    let cy = startY;
    (items || []).forEach(item => {
      checkY(8);
      doc.setFillColor(...color);
      doc.circle(16, cy - 1.5, 1.2, 'F');
      doc.setTextColor(...COLORS.white);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(item, W - 40);
      doc.text(lines, 20, cy);
      cy += lines.length * 5 + 2;
    });
    return cy;
  };

  // ── PAGE 1: Cover ─────────────────────────────────────────────
  fillPage();

  // Header gradient bar
  doc.setFillColor(...COLORS.blue);
  doc.rect(0, 0, W, 45, 'F');
  doc.setFillColor(...COLORS.purple);
  doc.rect(0, 35, W, 10, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('AI API Failure Predictor', W / 2, 18, { align: 'center' });

  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.text('Weekly Intelligence Report', W / 2, 28, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(200, 210, 255);
  doc.text(`Generated: ${new Date(report.generatedAt).toLocaleString()}`, W / 2, 38, { align: 'center' });

  y = 58;

  // Headline box
  doc.setFillColor(...COLORS.card);
  doc.roundedRect(10, y, W - 20, 22, 3, 3, 'F');
  doc.setDrawColor(...COLORS.blue);
  doc.setLineWidth(0.5);
  doc.roundedRect(10, y, W - 20, 22, 3, 3, 'S');

  doc.setTextColor(...COLORS.white);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  const headlineLines = doc.splitTextToSize(report.headline || 'Weekly API Report', W - 30);
  doc.text(headlineLines, W / 2, y + 8, { align: 'center' });

  y += 30;

  // Stats row
  const stats = [
    { label: 'APIs Analyzed', value: String(report.apiCount || 0), color: COLORS.blue },
    { label: 'Overall Health', value: (report.overallHealth || 'N/A').toUpperCase(), color: healthColor(report.overallHealth) },
    { label: 'Period', value: '7 Days', color: COLORS.purple },
    { label: 'Report Type', value: 'AI Generated', color: COLORS.green },
  ];

  const boxW = (W - 25) / 4;
  stats.forEach((s, i) => {
    const bx = 10 + i * (boxW + 1.5);
    doc.setFillColor(...COLORS.card);
    doc.roundedRect(bx, y, boxW, 22, 2, 2, 'F');
    doc.setDrawColor(...s.color);
    doc.setLineWidth(0.4);
    doc.roundedRect(bx, y, boxW, 22, 2, 2, 'S');
    doc.setTextColor(...s.color);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(s.value, bx + boxW / 2, y + 10, { align: 'center' });
    doc.setTextColor(...COLORS.gray);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(s.label, bx + boxW / 2, y + 17, { align: 'center' });
  });

  y += 32;

  // Top Issues
  y = sectionTitle('🚨  Top Issues This Week', y);
  y = bulletList(report.topIssues, COLORS.red, y + 2);
  y += 4;

  checkY(30);
  y = sectionTitle('✅  Improvements', y);
  y = bulletList(report.improvements, COLORS.green, y + 2);
  y += 4;

  checkY(30);
  y = sectionTitle('🔮  Predictions for Next Week', y);
  y = bulletList(report.predictions, COLORS.purple, y + 2);
  y += 4;

  checkY(30);
  y = sectionTitle('🔧  Recommendations', y);
  y = bulletList(report.recommendations, COLORS.blue, y + 2);
  y += 4;

  // ── PAGE 2: API Health Scores ─────────────────────────────────
  if (allScores.length > 0) {
    addPage();

    doc.setFillColor(...COLORS.blue);
    doc.rect(0, 0, W, 18, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('API Health Scores', W / 2, 12, { align: 'center' });
    y = 28;

    autoTable(doc, {
      startY: y,
      head: [['API Name', 'Grade', 'Score', 'Uptime %', 'Avg Latency', 'Timeout %', 'Trend', 'Risk Score']],
      body: allScores.map(s => [
        s.api?.name || '—',
        s.grade || '—',
        `${s.score}/100`,
        `${s.breakdown?.uptime ?? '—'}%`,
        `${s.breakdown?.avgLatency ?? '—'}ms`,
        `${s.breakdown?.timeoutRate ?? '—'}%`,
        s.breakdown?.trend || '—',
        `${s.riskScore ?? '—'}/100`,
      ]),
      styles: {
        fillColor: COLORS.card,
        textColor: COLORS.white,
        fontSize: 8,
        cellPadding: 3,
        lineColor: COLORS.lightGray,
        lineWidth: 0.3,
      },
      headStyles: {
        fillColor: COLORS.blue,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
      },
      alternateRowStyles: { fillColor: [20, 29, 53] },
      columnStyles: {
        1: { halign: 'center', fontStyle: 'bold' },
        2: { halign: 'center' },
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const grade = data.cell.raw;
          doc.setTextColor(...gradeColor(grade));
        }
      },
      margin: { left: 10, right: 10 },
    });

    y = doc.lastAutoTable.finalY + 10;
  }

  // ── PAGE 3: API Highlights ────────────────────────────────────
  if (report.apiHighlights?.length > 0) {
    checkY(60);
    y = sectionTitle('📌  API Highlights', y);
    y += 4;

    report.apiHighlights.forEach((h) => {
      checkY(18);
      const statusColor = h.status === 'improved' ? COLORS.green : h.status === 'degraded' ? COLORS.red : COLORS.gray;
      doc.setFillColor(...COLORS.card);
      doc.roundedRect(10, y, W - 20, 14, 2, 2, 'F');
      badge(h.status?.toUpperCase() || 'STABLE', 14, y + 8, statusColor);
      doc.setTextColor(...COLORS.white);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text(h.name || '', 55, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.gray);
      doc.setFontSize(8);
      const noteLines = doc.splitTextToSize(h.note || '', W - 70);
      doc.text(noteLines, 55, y + 11);
      y += 17;
    });
  }

  // ── Footer on all pages ───────────────────────────────────────
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFillColor(...COLORS.lightGray);
    doc.rect(0, H - 10, W, 10, 'F');
    doc.setTextColor(...COLORS.gray);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('AI API Failure Predictor — Confidential', 12, H - 4);
    doc.text(`Page ${i} of ${totalPages}`, W - 12, H - 4, { align: 'right' });
    doc.text(new Date().toLocaleDateString(), W / 2, H - 4, { align: 'center' });
  }

  const filename = `api-weekly-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
};
