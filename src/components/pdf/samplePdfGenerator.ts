import { jsPDF } from 'jspdf';

/**
 * Detects standard paper size from PDF points (72 points = 1 inch = 25.4 mm)
 */
export function getStandardPaperFormat(widthPt: number, heightPt: number): {
  format: 'A0' | 'A1' | 'A2' | 'A3' | 'A4' | 'Custom';
  widthMm: number;
  heightMm: number;
} {
  const ptToMm = 25.4 / 72;
  const wMm = Math.round(widthPt * ptToMm);
  const hMm = Math.round(heightPt * ptToMm);
  const maxDim = Math.max(wMm, hMm);
  const minDim = Math.min(wMm, hMm);

  // Tolerances +/- 5mm
  if (Math.abs(maxDim - 1189) <= 10 && Math.abs(minDim - 841) <= 10) {
    return { format: 'A0', widthMm: wMm, heightMm: hMm };
  }
  if (Math.abs(maxDim - 841) <= 8 && Math.abs(minDim - 594) <= 8) {
    return { format: 'A1', widthMm: wMm, heightMm: hMm };
  }
  if (Math.abs(maxDim - 594) <= 6 && Math.abs(minDim - 420) <= 6) {
    return { format: 'A2', widthMm: wMm, heightMm: hMm };
  }
  if (Math.abs(maxDim - 420) <= 5 && Math.abs(minDim - 297) <= 5) {
    return { format: 'A3', widthMm: wMm, heightMm: hMm };
  }
  if (Math.abs(maxDim - 297) <= 4 && Math.abs(minDim - 210) <= 4) {
    return { format: 'A4', widthMm: wMm, heightMm: hMm };
  }

  return { format: 'Custom', widthMm: wMm, heightMm: hMm };
}

/**
 * Generates an Architectural Blueprint vector PDF in standard A1 landscape (841 x 594 mm)
 */
export function generateArchitecturalA1Pdf(): Uint8Array {
  // A1 in mm: 841 x 594
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [594, 841],
  });

  const w = 841;
  const h = 594;

  // Outer Border & Margins
  doc.setDrawColor(15, 23, 42); // slate-900
  doc.setLineWidth(1.5);
  doc.rect(20, 20, w - 40, h - 40);

  // Inner Border
  doc.setLineWidth(0.5);
  doc.rect(23, 23, w - 46, h - 46);

  // Title Block (Cartouche) at bottom right
  const tbW = 280;
  const tbH = 120;
  const tbX = w - 23 - tbW;
  const tbY = h - 23 - tbH;

  doc.setFillColor(248, 250, 252);
  doc.rect(tbX, tbY, tbW, tbH, 'FD');
  doc.line(tbX, tbY + 25, tbX + tbW, tbY + 25);
  doc.line(tbX, tbY + 50, tbX + tbW, tbY + 50);
  doc.line(tbX, tbY + 75, tbX + tbW, tbY + 75);
  doc.line(tbX + 140, tbY + 25, tbX + 140, tbY + tbH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AL-BUNYAN ENGINEERING & CONTRACTING', tbX + 15, tbY + 16);

  doc.setFontSize(11);
  doc.text('PROJECT:', tbX + 10, tbY + 35);
  doc.setFont('helvetica', 'normal');
  doc.text('Al Madam Modern Villa Development (G+1)', tbX + 10, tbY + 43);

  doc.setFont('helvetica', 'bold');
  doc.text('DISCIPLINE: ARCHITECTURAL', tbX + 10, tbY + 60);
  doc.setFont('helvetica', 'normal');
  doc.text('Ground Floor Architectural Plan & Rooms Layout', tbX + 10, tbY + 68);

  doc.setFont('helvetica', 'bold');
  doc.text('DRAWING NO:', tbX + 150, tbY + 35);
  doc.setFontSize(16);
  doc.setTextColor(2, 132, 199);
  doc.text('A-101 (REV 03)', tbX + 150, tbY + 45);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('SCALE: 1:100 @ A1', tbX + 150, tbY + 62);
  doc.text('DATE: MARCH 2026', tbX + 150, tbY + 70);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('MUNICIPALITY APPROVAL: DMA-SHJ-2026-8819', tbX + 10, tbY + 88);
  doc.text('CONSULTANT: Al-Madam Engineering Consultancy', tbX + 10, tbY + 98);
  doc.text('CONTRACTOR: Al-Bunyan Construction Management', tbX + 10, tbY + 108);

  // Drawing Elements - Structural Grid
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.3);
  const gridStartX = 80;
  const gridStartY = 60;
  const gridSpacing = 90;

  for (let i = 0; i < 6; i++) {
    const gx = gridStartX + i * gridSpacing;
    doc.line(gx, gridStartY - 10, gx, gridStartY + 360);
    // Grid Bubble
    doc.circle(gx, gridStartY - 15, 6);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(String.fromCharCode(65 + i), gx - 2, gridStartY - 13);
  }

  for (let j = 0; j < 5; j++) {
    const gy = gridStartY + j * gridSpacing;
    doc.line(gridStartX - 10, gy, gridStartX + 460, gy);
    // Grid Bubble
    doc.circle(gridStartX - 15, gy, 6);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`${j + 1}`, gridStartX - 17, gy + 2);
  }

  // Exterior Walls
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.2);
  doc.rect(gridStartX, gridStartY, 450, 360);

  // Interior Partitions
  doc.setLineWidth(0.8);
  // Living Room / Majlis Partition
  doc.rect(gridStartX, gridStartY, 220, 180);
  doc.rect(gridStartX + 220, gridStartY, 230, 180);
  doc.rect(gridStartX, gridStartY + 180, 160, 180);
  doc.rect(gridStartX + 160, gridStartY + 180, 140, 180);
  doc.rect(gridStartX + 300, gridStartY + 180, 150, 180);

  // Room Labels
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('MAIN MAJLIS / RECEPTION', gridStartX + 45, gridStartY + 85);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Area: 79.20 m² | FFL: +0.45m', gridStartX + 45, gridStartY + 95);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('FAMILY LIVING & DINING', gridStartX + 255, gridStartY + 85);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Area: 82.80 m² | FFL: +0.45m', gridStartX + 255, gridStartY + 95);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('MASTER BEDROOM SUITE', gridStartX + 25, gridStartY + 265);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Area: 57.60 m² | FFL: +0.45m', gridStartX + 25, gridStartY + 275);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('CENTRAL FOYER & STAIRS', gridStartX + 175, gridStartY + 265);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Area: 50.40 m²', gridStartX + 175, gridStartY + 275);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('GOURMET KITCHEN & PANTRY', gridStartX + 315, gridStartY + 265);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Area: 54.00 m² | FFL: +0.45m', gridStartX + 315, gridStartY + 275);

  // Vector Dimension Lines
  doc.setDrawColor(2, 132, 199);
  doc.setLineWidth(0.4);
  doc.line(gridStartX, gridStartY - 30, gridStartX + 450, gridStartY - 30);
  doc.text('TOTAL WIDTH: 25.00 METERS', gridStartX + 180, gridStartY - 33);

  doc.line(gridStartX - 30, gridStartY, gridStartX - 30, gridStartY + 360);
  doc.text('TOTAL DEPTH: 20.00 METERS', gridStartX - 28, gridStartY + 180, { angle: 90 });

  // North Arrow
  const naX = 720;
  const naY = 70;
  doc.setDrawColor(15, 23, 42);
  doc.circle(naX, naY, 15);
  doc.triangle(naX, naY - 13, naX - 5, naY + 8, naX + 5, naY + 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('N', naX - 3, naY - 17);

  // Page 2: First Floor Plan
  doc.addPage([594, 841], 'landscape');

  // Outer Border & Margins
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.5);
  doc.rect(20, 20, w - 40, h - 40);
  doc.setLineWidth(0.5);
  doc.rect(23, 23, w - 46, h - 46);

  // Cartouche for Page 2
  doc.setFillColor(248, 250, 252);
  doc.rect(tbX, tbY, tbW, tbH, 'FD');
  doc.line(tbX, tbY + 25, tbX + tbW, tbY + 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AL-BUNYAN ENGINEERING & CONTRACTING', tbX + 15, tbY + 16);
  doc.setFontSize(11);
  doc.text('DRAWING NO: A-102 (FIRST FLOOR PLAN)', tbX + 15, tbY + 40);
  doc.text('SCALE: 1:100 @ A1', tbX + 15, tbY + 55);

  doc.setFontSize(16);
  doc.text('FIRST FLOOR - 4 BEDROOM SUITES + BALCONIES', gridStartX + 80, gridStartY + 40);
  doc.rect(gridStartX, gridStartY + 60, 450, 300);
  doc.text('BEDROOM 01 (32 m²)', gridStartX + 40, gridStartY + 140);
  doc.text('BEDROOM 02 (34 m²)', gridStartX + 260, gridStartY + 140);
  doc.text('BEDROOM 03 (30 m²)', gridStartX + 40, gridStartY + 260);
  doc.text('BEDROOM 04 (36 m²)', gridStartX + 260, gridStartY + 260);

  return new Uint8Array(doc.output('arraybuffer'));
}

/**
 * Generates a high-precision Structural Plan in standard A0 format (1189 x 841 mm)
 */
export function generateStructuralA0Pdf(): Uint8Array {
  // A0 in mm: 1189 x 841
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [841, 1189],
  });

  const w = 1189;
  const h = 841;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(2.0);
  doc.rect(25, 25, w - 50, h - 50);

  // Title Block
  const tbW = 340;
  const tbH = 140;
  const tbX = w - 30 - tbW;
  const tbY = h - 30 - tbH;

  doc.setFillColor(241, 245, 249);
  doc.rect(tbX, tbY, tbW, tbH, 'FD');
  doc.line(tbX, tbY + 30, tbX + tbW, tbY + 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('AL-BUNYAN STRUCTURAL ENGINEERING', tbX + 20, tbY + 20);

  doc.setFontSize(13);
  doc.text('DRAWING: FOUNDATIONS & ISOLATED FOOTINGS (S-201)', tbX + 20, tbY + 50);
  doc.text('PROJECT: VILLA RESIDENCE - AL MADAM SHARJAH', tbX + 20, tbY + 68);
  doc.text('CONCRETE GRADE: C35/45 SULFATE RESISTANT', tbX + 20, tbY + 86);
  doc.text('REBAR: GRADE 500B HIGH YIELD DEFORMED BARS', tbX + 20, tbY + 104);
  doc.text('PAPER FORMAT: ISO A0 (1189 x 841 mm)', tbX + 20, tbY + 122);

  // Isolated Footings Grid
  const startX = 120;
  const startY = 100;
  const stepX = 140;
  const stepY = 120;

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      const fx = startX + c * stepX;
      const fy = startY + r * stepY;

      // Footing Outer (F1 / F2 / F3)
      const fw = (c === 0 || c === 4) ? 70 : 85;
      const fh = (r === 0 || r === 3) ? 70 : 85;

      doc.setDrawColor(2, 132, 199);
      doc.setLineWidth(1.0);
      doc.rect(fx - fw / 2, fy - fh / 2, fw, fh);

      // Column Neck (C1)
      doc.setDrawColor(15, 23, 42);
      doc.setFillColor(15, 23, 42);
      doc.rect(fx - 12, fy - 12, 24, 24, 'FD');

      // Tie Beams / Ground Beams (TB1)
      if (c < 4) {
        doc.setDrawColor(71, 85, 105);
        doc.setLineWidth(0.7);
        doc.line(fx + fw / 2, fy - 8, fx + stepX - ((c + 1 === 4) ? 35 : 42.5), fy - 8);
        doc.line(fx + fw / 2, fy + 8, fx + stepX - ((c + 1 === 4) ? 35 : 42.5), fy + 8);
      }
      if (r < 3) {
        doc.line(fx - 8, fy + fh / 2, fx - 8, fy + stepY - ((r + 1 === 3) ? 35 : 42.5));
        doc.line(fx + 8, fy + fh / 2, fx + 8, fy + stepY - ((r + 1 === 3) ? 35 : 42.5));
      }

      // Footing Label
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(2, 132, 199);
      doc.text(`F${(r + c) % 3 + 1} (${fw * 2}x${fh * 2}cm)`, fx - 22, fy + fh / 2 + 8);
    }
  }

  return new Uint8Array(doc.output('arraybuffer'));
}

/**
 * Generates a 100+ page test specifications book to rigorously verify memory,
 * page virtualization, thumbnail lazy loading, and rapid page jumping!
 */
export function generateMultiPageSpecBook(pageCount: number = 25): Uint8Array {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  for (let i = 1; i <= pageCount; i++) {
    if (i > 1) {
      doc.addPage('a4', 'portrait');
    }

    // Header Bar
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 24, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('AL-BUNYAN MASTER ENGINEERING SPECIFICATIONS', 14, 14);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`Document Reference: SPEC-SHJ-2026-VOL-${i} | Page ${i} of ${pageCount}`, 14, 20);

    // Section Content
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`SECTION ${i}.0 — ENGINEERING STANDARDS & CLAUSES`, 14, 38);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);

    const paragraphs = [
      `1.0 SCOPE OF WORK: This section outlines the mandatory technical standards for UAE construction works in the Emirate of Sharjah. All materials and construction practices shall comply with Sharjah Municipality Code, DM Standards, and International Building Code (IBC 2024).`,
      `2.0 QUALITY ASSURANCE: The Contractor shall maintain an ISO 9001 quality management protocol on site. Concrete batch tickets, steel mill test certificates, and waterproofing warranty certificates must be submitted to the Supervising Consultant 48 hours prior to inspection.`,
      `3.0 QUANTITY SURVEYING & BILL OF QUANTITIES: All linear and area measurements must be recorded digitally via the Al-Bunyan Takeoff Engine. Deductions for openings exceeding 0.50 m² must be accounted for in accordance with the Standard Method of Measurement (CESMM4).`,
      `4.0 SAFETY & ENVIRONMENTAL PROTOCOLS: Daily safety inspections shall be conducted by a certified Safety Officer. PPE compliance, scaffolding tag checks, and heat stress prevention protocols are strictly mandatory on all active villa construction zones.`,
    ];

    let curY = 50;
    paragraphs.forEach((p) => {
      const lines = doc.splitTextToSize(p, 180);
      doc.text(lines, 14, curY);
      curY += lines.length * 6 + 8;
    });

    // Verification Box
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, curY + 5, 182, 35, 2, 2, 'FD');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(2, 132, 199);
    doc.text(`AUDIT SIGN-OFF BLOCK FOR SPECIFICATION SECTION #${i}`, 20, curY + 16);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Supervising Engineer Approval: Certified for construction execution`, 20, curY + 24);
    doc.text(`Audit Checksum: 0x${(i * 1337).toString(16).toUpperCase()} | Timestamp: 2026-03-03T12:00:00Z`, 20, curY + 32);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Confidential Engineering Document — Al-Bunyan Construction Core System', 14, 288);
    doc.text(`Page ${i}`, 190, 288);
  }

  return new Uint8Array(doc.output('arraybuffer'));
}
