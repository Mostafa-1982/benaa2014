import React from 'react';
import { DrawingSheet } from '../../types/takeoff';

interface BlueprintSvgRendererProps {
  sheet: DrawingSheet;
  width: number;
  height: number;
}

/**
 * High-definition CAD blueprint vector renderer for engineering sheets
 * (Architectural, Structural, Electrical, Plumbing) with authentic Sharjah/UAE title blocks,
 * dimension strings, grid axes, and architectural symbols.
 */
export const BlueprintSvgRenderer: React.FC<BlueprintSvgRendererProps> = ({
  sheet,
  width,
  height,
}) => {
  const isArch = sheet.discipline === 'architectural';
  const isStruct = sheet.discipline === 'structural';
  const isElec = sheet.discipline === 'electrical';
  const isPlumb = sheet.discipline === 'mechanical';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="select-none pointer-events-none"
      style={{ backgroundColor: '#ffffff' }}
    >
      <defs>
        {/* Engineering Crosshatch Patterns */}
        <pattern id="concrete-hatch" width="20" height="20" patternUnits="userSpaceOnUse">
          <line x1="0" y1="20" x2="20" y2="0" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="5" cy="5" r="1" fill="#94a3b8" />
          <circle cx="15" cy="15" r="1.5" fill="#94a3b8" />
          <circle cx="12" cy="7" r="0.8" fill="#64748b" />
        </pattern>
        <pattern id="block-hatch" width="16" height="16" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="16" y2="16" stroke="#e2e8f0" strokeWidth="1" />
          <line x1="16" y1="0" x2="0" y2="16" stroke="#e2e8f0" strokeWidth="1" />
        </pattern>
        <pattern id="grid-dots" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="1.2" fill="#e2e8f0" />
        </pattern>
      </defs>

      {/* Grid Pattern Background */}
      <rect x="0" y="0" width={width} height={height} fill="url(#grid-dots)" />

      {/* Sheet Outer Border & Drawing Frame */}
      <rect
        x="30"
        y="30"
        width={width - 60}
        height={height - 60}
        fill="none"
        stroke="#0f172a"
        strokeWidth="3"
      />
      <rect
        x="40"
        y="40"
        width={width - 80}
        height={height - 80}
        fill="none"
        stroke="#475569"
        strokeWidth="1"
      />

      {/* Structural Grid Axes Lines (A, B, C, D & 1, 2, 3, 4) */}
      <g stroke="#94a3b8" strokeDasharray="8 4 2 4" strokeWidth="1.2" opacity="0.85">
        {/* Horizontal Grids */}
        <line x1="100" y1="200" x2={width - 320} y2="200" />
        <line x1="100" y1="460" x2={width - 320} y2="460" />
        <line x1="100" y1="720" x2={width - 320} y2="720" />

        {/* Vertical Grids */}
        <line x1="200" y1="100" x2="200" y2={height - 100} />
        <line x1="580" y1="100" x2="580" y2={height - 100} />
        <line x1="860" y1="100" x2="860" y2={height - 100} />
        <line x1="1120" y1="100" x2="1120" y2={height - 100} />
      </g>

      {/* Grid Axis Bubbles */}
      <g fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" fontSize="12" fontWeight="bold" textAnchor="middle">
        {/* Horizontal: 1, 2, 3 */}
        <circle cx="100" cy="200" r="14" />
        <text x="100" y="204" fill="#0f172a">1</text>
        <circle cx="100" cy="460" r="14" />
        <text x="100" y="464" fill="#0f172a">2</text>
        <circle cx="100" cy="720" r="14" />
        <text x="100" y="724" fill="#0f172a">3</text>

        {/* Vertical: A, B, C, D */}
        <circle cx="200" cy="100" r="14" />
        <text x="200" y="104" fill="#0f172a">A</text>
        <circle cx="580" cy="100" r="14" />
        <text x="580" y="104" fill="#0f172a">B</text>
        <circle cx="860" cy="100" r="14" />
        <text x="860" y="104" fill="#0f172a">C</text>
        <circle cx="1120" cy="100" r="14" />
        <text x="1120" y="104" fill="#0f172a">D</text>
      </g>

      {/* Dimension Lines with Authentic Sharjah CAD Annotations */}
      <g stroke="#334155" strokeWidth="1.2">
        {/* Top Total Width Dimension (23.00 m) */}
        <line x1="200" y1="140" x2="1120" y2="140" markerStart="url(#tick)" markerEnd="url(#tick)" />
        <line x1="200" y1="130" x2="200" y2="150" strokeWidth="1.5" />
        <line x1="1120" y1="130" x2="1120" y2="150" strokeWidth="1.5" />
        <rect x="630" y="128" width="60" height="18" fill="#ffffff" />
        <text x="660" y="142" fontSize="12" fontWeight="bold" fill="#0f172a" textAnchor="middle" fontFamily="monospace">
          23.00 m
        </text>

        {/* Left Total Height Dimension (13.00 m) */}
        <line x1="140" y1="200" x2="140" y2="720" />
        <line x1="130" y1="200" x2="150" y2="200" strokeWidth="1.5" />
        <line x1="130" y1="720" x2="150" y2="720" strokeWidth="1.5" />
        <rect x="110" y="450" width="60" height="18" fill="#ffffff" />
        <text x="140" y="464" fontSize="12" fontWeight="bold" fill="#0f172a" textAnchor="middle" fontFamily="monospace">
          13.00 m
        </text>
      </g>

      {/* ARCHITECTURAL DISCIPLINE ELEMENTS */}
      {isArch && (
        <g id="arch-layout">
          {/* Main External Thick Building Perimeter Walls (20cm - 30cm) */}
          <rect
            x="190"
            y="190"
            width="940"
            height="540"
            fill="none"
            stroke="#1e293b"
            strokeWidth="18"
            strokeLinejoin="miter"
          />

          {/* Internal Room Partitions (20cm Blockwork) */}
          {/* Living / Majlis Divider */}
          <line x1="580" y1="190" x2="580" y2="470" stroke="#334155" strokeWidth="10" />
          {/* Corridor Divider */}
          <line x1="190" y1="470" x2="860" y2="470" stroke="#334155" strokeWidth="10" />
          {/* Master Bedroom Divider */}
          <line x1="860" y1="190" x2="860" y2="730" stroke="#334155" strokeWidth="10" />
          {/* Kitchen / Dining Divider */}
          <line x1="580" y1="470" x2="580" y2="730" stroke="#334155" strokeWidth="10" />

          {/* Door Openings & Swings */}
          {/* Main Entrance Door (Double Swing) */}
          <g transform="translate(540, 180)">
            <rect x="0" y="0" width="80" height="20" fill="#ffffff" stroke="#0284c7" strokeWidth="1.5" />
            <path d="M 0,0 A 40,40 0 0,1 40,40" fill="none" stroke="#0284c7" strokeDasharray="3 3" />
            <path d="M 80,0 A 40,40 0 0,0 40,40" fill="none" stroke="#0284c7" strokeDasharray="3 3" />
          </g>

          {/* Room Labels and Dimensions */}
          <g fontSize="13" fontWeight="bold" fill="#1e293b" textAnchor="middle">
            {/* Majlis / Living Room */}
            <rect x="330" y="300" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="390" y="322" fill="#0f172a">مجلس الرجال الرئيسي</text>
            <text x="390" y="340" fontSize="11" fill="#64748b" fontWeight="normal">9.50m × 6.75m (64.1 m²)</text>

            {/* Dining / Family Hall */}
            <rect x="670" y="300" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="730" y="322" fill="#0f172a">صالة المعيشة والطعام</text>
            <text x="730" y="340" fontSize="11" fill="#64748b" fontWeight="normal">7.00m × 6.75m (47.2 m²)</text>

            {/* Master Suite */}
            <rect x="940" y="300" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="1000" y="322" fill="#0f172a">جناح الماستر الرئيسي</text>
            <text x="1000" y="340" fontSize="11" fill="#64748b" fontWeight="normal">6.50m × 6.75m (43.8 m²)</text>

            {/* Kitchen & Pantry */}
            <rect x="330" y="560" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="390" y="582" fill="#0f172a">المطبخ الرئيسي والخدمات</text>
            <text x="390" y="600" fontSize="11" fill="#64748b" fontWeight="normal">9.50m × 6.25m (59.3 m²)</text>

            {/* Guest Bedrooms */}
            <rect x="670" y="560" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="730" y="582" fill="#0f172a">غرفة نوم الضيوف</text>
            <text x="730" y="600" fontSize="11" fill="#64748b" fontWeight="normal">7.00m × 6.25m (43.7 m²)</text>

            {/* Terrace / Veranda */}
            <rect x="940" y="560" width="120" height="50" rx="4" fill="#ffffff" opacity="0.9" stroke="#cbd5e1" />
            <text x="1000" y="582" fill="#0f172a">التراس الخارجي والحديقة</text>
            <text x="1000" y="600" fontSize="11" fill="#64748b" fontWeight="normal">6.50m × 6.25m (40.6 m²)</text>
          </g>

          {/* Windows (Double Line Glazing) */}
          <g stroke="#0284c7" strokeWidth="4">
            <line x1="280" y1="190" x2="440" y2="190" />
            <line x1="720" y1="190" x2="880" y2="190" />
            <line x1="1000" y1="190" x2="1080" y2="190" />
            <line x1="1130" y1="320" x2="1130" y2="440" />
            <line x1="1130" y1="560" x2="1130" y2="660" />
            <line x1="280" y1="730" x2="440" y2="730" />
            <line x1="720" y1="730" x2="840" y2="730" />
          </g>
        </g>
      )}

      {/* STRUCTURAL DISCIPLINE ELEMENTS */}
      {isStruct && (
        <g id="struct-layout">
          {/* Tie Beams (الميد الأرضية) */}
          <g fill="none" stroke="#0284c7" strokeWidth="14" opacity="0.75">
            <rect x="200" y="200" width="920" height="520" />
            <line x1="580" y1="200" x2="580" y2="720" />
            <line x1="860" y1="200" x2="860" y2="720" />
            <line x1="200" y1="460" x2="1120" y2="460" />
          </g>

          {/* Isolated Footings (القواعد المنفصلة F1, F2, F3) */}
          {[
            { x: 200, y: 200, label: 'F1 (2.8×2.8)' },
            { x: 580, y: 200, label: 'F2 (3.2×3.2)' },
            { x: 860, y: 200, label: 'F2 (3.2×3.2)' },
            { x: 1120, y: 200, label: 'F1 (2.8×2.8)' },
            { x: 200, y: 460, label: 'F2 (3.2×3.2)' },
            { x: 580, y: 460, label: 'F3 (3.6×3.6)' },
            { x: 860, y: 460, label: 'F3 (3.6×3.6)' },
            { x: 1120, y: 460, label: 'F2 (3.2×3.2)' },
            { x: 200, y: 720, label: 'F1 (2.8×2.8)' },
            { x: 580, y: 720, label: 'F2 (3.2×3.2)' },
            { x: 860, y: 720, label: 'F2 (3.2×3.2)' },
            { x: 1120, y: 720, label: 'F1 (2.8×2.8)' },
          ].map((footing, idx) => (
            <g key={idx}>
              {/* Footing Area */}
              <rect
                x={footing.x - 55}
                y={footing.y - 55}
                width="110"
                height="110"
                fill="url(#concrete-hatch)"
                stroke="#0369a1"
                strokeWidth="2.5"
                strokeDasharray="4 2"
              />
              {/* Column (العمود C1 / C2) */}
              <rect
                x={footing.x - 14}
                y={footing.y - 20}
                width="28"
                height="40"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x={footing.x}
                y={footing.y + 72}
                fontSize="10"
                fontWeight="bold"
                fill="#0369a1"
                textAnchor="middle"
              >
                {footing.label}
              </text>
            </g>
          ))}

          {/* Rebar Details Callout */}
          <g transform="translate(320, 310)">
            <rect x="0" y="0" width="220" height="75" rx="6" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.5" />
            <text x="110" y="22" fontSize="12" fontWeight="bold" fill="#0f172a" textAnchor="middle">
              جدول تسليح الميد الأرضية TB-01
            </text>
            <text x="110" y="42" fontSize="11" fill="#334155" textAnchor="middle">
              Bottom: 4 Y 16 mm + Top: 3 Y 14 mm
            </text>
            <text x="110" y="60" fontSize="10" fill="#0284c7" textAnchor="middle">
              Stirrups: Y 8 mm @ 150 mm c/c
            </text>
          </g>
        </g>
      )}

      {/* ELECTRICAL DISCIPLINE ELEMENTS */}
      {isElec && (
        <g id="elec-layout">
          {/* Main Distribution Board (MDB) */}
          <rect x="210" y="450" width="20" height="36" fill="#eab308" stroke="#0f172a" strokeWidth="2" />
          <text x="240" y="472" fontSize="11" fontWeight="bold" fill="#a16207">MDB-GF</text>

          {/* Lighting Points Array */}
          {[
            { cx: 300, cy: 300 }, { cx: 400, cy: 300 }, { cx: 500, cy: 300 },
            { cx: 300, cy: 400 }, { cx: 400, cy: 400 }, { cx: 500, cy: 400 },
            { cx: 680, cy: 300 }, { cx: 780, cy: 300 }, { cx: 780, cy: 400 }, { cx: 680, cy: 400 },
            { cx: 960, cy: 300 }, { cx: 1040, cy: 300 }, { cx: 960, cy: 400 }, { cx: 1040, cy: 400 },
            { cx: 300, cy: 560 }, { cx: 400, cy: 560 }, { cx: 500, cy: 560 },
            { cx: 680, cy: 560 }, { cx: 780, cy: 560 }, { cx: 960, cy: 560 }, { cx: 1040, cy: 560 },
          ].map((pt, i) => (
            <g key={i}>
              <circle cx={pt.cx} cy={pt.cy} r="8" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
              <line x1={pt.cx - 6} y1={pt.cy} x2={pt.cx + 6} y2={pt.cy} stroke="#ca8a04" strokeWidth="1.5" />
              <line x1={pt.cx} y1={pt.cy - 6} x2={pt.cx} y2={pt.cy + 6} stroke="#ca8a04" strokeWidth="1.5" />
            </g>
          ))}

          {/* Conduit Routing Loops (Arching Lines) */}
          <path
            d="M 300,300 Q 350,280 400,300 Q 450,280 500,300"
            fill="none"
            stroke="#eab308"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
          <path
            d="M 300,400 Q 350,380 400,400 Q 450,380 500,400"
            fill="none"
            stroke="#eab308"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
          <path
            d="M 680,300 Q 730,280 780,300"
            fill="none"
            stroke="#eab308"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />

          {/* Power Sockets (13A Twin) */}
          {[
            { x: 195, y: 260 }, { x: 195, y: 360 }, { x: 575, y: 260 },
            { x: 855, y: 260 }, { x: 1125, y: 360 }, { x: 195, y: 640 },
          ].map((s, idx) => (
            <g key={idx} transform={`translate(${s.x}, ${s.y})`}>
              <rect x="-4" y="-8" width="8" height="16" fill="#0284c7" />
              <circle cx="0" cy="0" r="10" fill="none" stroke="#0284c7" strokeWidth="1.5" />
            </g>
          ))}
        </g>
      )}

      {/* MECHANICAL / PLUMBING DISCIPLINE ELEMENTS */}
      {isPlumb && (
        <g id="plumb-layout">
          {/* Main Inspection Chambers (غرف التفتيش IC-1, IC-2, IC-3) */}
          {[
            { x: 150, y: 780, label: 'IC-01 (600×600)' },
            { x: 500, y: 780, label: 'IC-02 (600×600)' },
            { x: 900, y: 780, label: 'IC-03 (600×600)' },
            { x: 1180, y: 780, label: 'IC-04 (600×600)' },
          ].map((ic, i) => (
            <g key={i}>
              <rect x={ic.x - 24} y={ic.y - 24} width="48" height="48" fill="#f8fafc" stroke="#0891b2" strokeWidth="3" />
              <rect x={ic.x - 14} y={ic.y - 14} width="28" height="28" fill="#cffafe" stroke="#0891b2" strokeWidth="1" />
              <text x={ic.x} y={ic.y + 40} fontSize="10" fontWeight="bold" fill="#0891b2" textAnchor="middle">
                {ic.label}
              </text>
            </g>
          ))}

          {/* Main Drainage 6" UPVC Pipe Line */}
          <line x1="150" y1="780" x2="1180" y2="780" stroke="#0891b2" strokeWidth="6" strokeLinecap="round" />
          <text x="650" y="770" fontSize="11" fontWeight="bold" fill="#0e7490" textAnchor="middle">
            160mm (6") UPVC Underground Drainage Slope 1:100
          </text>

          {/* Branch Lines from Bathrooms & Kitchen */}
          <line x1="390" y1="640" x2="390" y2="780" stroke="#06b6d4" strokeWidth="4" />
          <line x1="730" y1="640" x2="730" y2="780" stroke="#06b6d4" strokeWidth="4" />
          <line x1="1000" y1="640" x2="1000" y2="780" stroke="#06b6d4" strokeWidth="4" />

          {/* Water Supply PPR Cold & Hot Network */}
          <path
            d="M 210,210 L 1110,210 L 1110,710 L 210,710 Z"
            fill="none"
            stroke="#2563eb"
            strokeWidth="3"
            strokeDasharray="6 3"
          />
          <text x="660" y="200" fontSize="11" fontWeight="bold" fill="#1d4ed8" textAnchor="middle">
            32mm PPR Water Supply Loop from Overhead Tank
          </text>
        </g>
      )}

      {/* Official Plan Title Block (Al-Bunyan Standard Engineering Title Block) */}
      <g id="title-block" transform={`translate(${width - 340}, ${height - 230})`}>
        {/* Background Card */}
        <rect
          x="0"
          y="0"
          width="300"
          height="190"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="2"
          rx="4"
        />

        {/* Header Ribbon */}
        <rect x="0" y="0" width="300" height="38" fill="#0f172a" rx="3" />
        <text x="150" y="24" fill="#38bdf8" fontSize="13" fontWeight="900" textAnchor="middle">
          منظومة بُنيان لإدارة المقاولات والإنشاءات
        </text>

        {/* Content Rows */}
        <g fontSize="10" fill="#334155">
          <text x="280" y="58" textAnchor="end" fontWeight="bold">المشروع:</text>
          <text x="210" y="58" textAnchor="end" fill="#0f172a">فيلا سكنية فاخرة (G+1)</text>

          <text x="280" y="80" textAnchor="end" fontWeight="bold">الموقع:</text>
          <text x="210" y="80" textAnchor="end" fill="#0f172a">المدام - إمارة الشارقة</text>

          <text x="280" y="102" textAnchor="end" fontWeight="bold">المخطط:</text>
          <text x="210" y="102" textAnchor="end" fill="#0284c7" fontWeight="bold">{sheet.title}</text>

          <text x="280" y="124" textAnchor="end" fontWeight="bold">المقياس المعياري:</text>
          <text x="210" y="124" textAnchor="end" fill="#0f172a" fontFamily="monospace">SCALE 1:100 (1m = 40px)</text>

          <text x="280" y="146" textAnchor="end" fontWeight="bold">رقم اللوحة:</text>
          <text x="210" y="146" textAnchor="end" fill="#0f172a" fontWeight="bold">{sheet.sheetNumber || 'A-101'}</text>

          <text x="280" y="168" textAnchor="end" fontWeight="bold">تاريخ الاعتماد:</text>
          <text x="210" y="168" textAnchor="end" fill="#0f172a" fontFamily="monospace">2026-03-01</text>
        </g>
      </g>

      {/* North Arrow Symbol */}
      <g id="north-arrow" transform="translate(80, 100)">
        <circle cx="0" cy="0" r="22" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <path d="M 0,-18 L 8,14 L 0,8 Z" fill="#0f172a" />
        <path d="M 0,-18 L -8,14 L 0,8 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
        <text x="0" y="-24" fontSize="13" fontWeight="900" fill="#0f172a" textAnchor="middle">N</text>
      </g>

      {/* Graphical Scale Bar (0 to 10 Meters) */}
      <g id="scale-bar" transform={`translate(120, ${height - 65})`}>
        <rect x="0" y="0" width="400" height="8" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
        <rect x="0" y="0" width="80" height="8" fill="#0f172a" />
        <rect x="160" y="0" width="80" height="8" fill="#0f172a" />
        <rect x="320" y="0" width="80" height="8" fill="#0f172a" />
        <g fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a" textAnchor="middle">
          <text x="0" y="-4">0</text>
          <text x="80" y="-4">2m</text>
          <text x="160" y="-4">4m</text>
          <text x="240" y="-4">6m</text>
          <text x="320" y="-4">8m</text>
          <text x="400" y="-4">10 METERS</text>
        </g>
      </g>
    </svg>
  );
};
