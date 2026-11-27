import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { MapPin, Compass, Ruler, CheckCircle2, Info, Edit3, Save, X, AlertTriangle } from 'lucide-react';
import { GisPlotData, GisCoordinateSource } from '../../types';
import { Button, Card, Input, Select } from '../ui';
import {
  wgs84ToUtm40N,
  computePolygonMetrics,
  computeSetbackPolygon,
  classifyGisReliability,
} from '../../lib/gisSurveyEngine';

function buildNormalizedSvgPolygon(
  boundaryPoints: { x: number; y: number }[],
  innerPolygon: { x: number; y: number }[],
  viewWidth = 500,
  viewHeight = 360,
  pad = 58
) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of boundaryPoints) {
    minX = Math.min(minX, pt.x);
    maxX = Math.max(maxX, pt.x);
    minY = Math.min(minY, pt.y);
    maxY = Math.max(maxY, pt.y);
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const availW = viewWidth - pad * 2;
  const availH = viewHeight - pad * 2;
  const scale = Math.min(availW / spanX, availH / spanY);

  const offsetX = (viewWidth - spanX * scale) / 2;
  const offsetY = (viewHeight - spanY * scale) / 2;

  const projectPt = (pt: { x: number; y: number }) => ({
    sx: Number((offsetX + (pt.x - minX) * scale).toFixed(1)),
    // Invert Y axis so mathematical North (+Y) points UP in SVG
    sy: Number((viewHeight - (offsetY + (pt.y - minY) * scale)).toFixed(1)),
  });

  const outerSvgPts = boundaryPoints.map(projectPt);
  const innerSvgPts = innerPolygon.map(projectPt);

  const outerPointsStr = outerSvgPts.map((p) => `${p.sx},${p.sy}`).join(' ');
  const innerPointsStr = innerSvgPts.map((p) => `${p.sx},${p.sy}`).join(' ');

  const cx = outerSvgPts.reduce((s, p) => s + p.sx, 0) / Math.max(1, outerSvgPts.length);
  const cy = outerSvgPts.reduce((s, p) => s + p.sy, 0) / Math.max(1, outerSvgPts.length);

  return {
    outerSvgPts,
    innerSvgPts,
    outerPointsStr,
    innerPointsStr,
    center: { sx: Number(cx.toFixed(1)), sy: Number(cy.toFixed(1)) },
  };
}

export const GisPlotExplorer: React.FC = () => {
  const { t, language, projects, selectedProject, setSelectedProject, updateProject } = useApp();
  const isRtl = language === 'ar';

  const [activeLayer, setActiveLayer] = useState<'cadastral' | 'satellite'>('cadastral');
  const activeTargetProject = selectedProject || projects[0] || null;
  const [selectedPlot, setSelectedPlot] = useState<GisPlotData | null>(() => {
    return activeTargetProject?.gisData || null;
  });

  const [isEditingPlot, setIsEditingPlot] = useState(false);
  const [draftPlot, setDraftPlot] = useState<GisPlotData | null>(selectedPlot);
  const [isSavingPlot, setIsSavingPlot] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (selectedProject?.gisData) {
      setSelectedPlot(selectedProject.gisData);
      setDraftPlot(selectedProject.gisData);
    } else if (projects.length > 0 && projects[0]?.gisData) {
      setSelectedPlot(projects[0].gisData);
      setDraftPlot(projects[0].gisData);
    } else {
      setSelectedPlot(null);
      setDraftPlot(null);
    }
    setIsEditingPlot(false);
  }, [selectedProject, projects]);

  const handleSelectProjectPlot = (projectId: string) => {
    const prj = projects.find((p) => p.id === projectId);
    if (prj) {
      setSelectedProject(prj);
      setSelectedPlot(prj.gisData);
      setDraftPlot(prj.gisData);
      setIsEditingPlot(false);
    }
  };

  const utm = useMemo(() => {
    if (!selectedPlot) return null;
    return wgs84ToUtm40N(Number(selectedPlot.latitude), Number(selectedPlot.longitude));
  }, [selectedPlot]);

  const polyMetrics = useMemo(() => {
    if (!selectedPlot?.boundaryPoints || selectedPlot.boundaryPoints.length < 3) return null;
    return computePolygonMetrics(selectedPlot.boundaryPoints);
  }, [selectedPlot?.boundaryPoints]);

  const setbackResult = useMemo(() => {
    if (!selectedPlot?.boundaryPoints || selectedPlot.boundaryPoints.length < 3) return null;
    return computeSetbackPolygon(selectedPlot.boundaryPoints, selectedPlot.setbacks);
  }, [selectedPlot?.boundaryPoints, selectedPlot?.setbacks]);

  const reliability = useMemo(() => classifyGisReliability(selectedPlot || undefined), [selectedPlot]);

  const svgGeometry = useMemo(() => {
    if (!selectedPlot?.boundaryPoints || selectedPlot.boundaryPoints.length < 3 || !polyMetrics) return null;
    return buildNormalizedSvgPolygon(
      selectedPlot.boundaryPoints,
      setbackResult?.innerPolygon || []
    );
  }, [selectedPlot?.boundaryPoints, polyMetrics, setbackResult]);

  const handleSavePlotEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTargetProject || !draftPlot) return;
    setIsSavingPlot(true);

    const normalizedSqFt = Math.max(0, Number(draftPlot.plotAreaSqFt) || 0);
    const computedSqM = Math.round(normalizedSqFt * 0.092903);
    const rawLat = Number(draftPlot.latitude);
    const rawLon = Number(draftPlot.longitude);
    const lat = Number.isFinite(rawLat) ? rawLat : 0;
    const lon = Number.isFinite(rawLon) ? rawLon : 0;
    const computedUtm = wgs84ToUtm40N(lat, lon);

    const draftWithCoords: GisPlotData = {
      ...draftPlot,
      plotAreaSqFt: normalizedSqFt,
      plotAreaSqM: computedSqM,
      builtUpAreaSqFt: Math.max(0, Number(draftPlot.builtUpAreaSqFt) || 0),
      latitude: lat,
      longitude: lon,
      coordinateSource: lat === 0 && lon === 0 ? 'unverified' : draftPlot.coordinateSource || 'manual_entry',
      utmEasting: computedUtm?.easting,
      utmNorthing: computedUtm?.northing,
      setbacks: {
        front: Math.max(0, Number(draftPlot.setbacks.front) || 0),
        rear: Math.max(0, Number(draftPlot.setbacks.rear) || 0),
        sideLeft: Math.max(0, Number(draftPlot.setbacks.sideLeft) || 0),
        sideRight: Math.max(0, Number(draftPlot.setbacks.sideRight) || 0),
      },
    };

    const nextReliability = classifyGisReliability(draftWithCoords);
    const nextPlot: GisPlotData = {
      ...draftWithCoords,
      reliabilityStatus: nextReliability.status,
    };

    await updateProject(activeTargetProject.id, { gisData: nextPlot });
    setSelectedPlot(nextPlot);
    setDraftPlot(nextPlot);
    setIsEditingPlot(false);
    setIsSavingPlot(false);
    setSaveFeedback(
      isRtl
        ? `تم حفظ تحديثات قطعة الأرض #${nextPlot.plotNumber} (${nextReliability.status}) ومزامنتها مع المشروع والتقارير.`
        : `Plot #${nextPlot.plotNumber} updates (${nextReliability.status}) saved and synced.`
    );
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const reliabilityBadgeClass =
    reliability.status === 'SURVEY VERIFIED'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
      : reliability.status === 'TITLE DEED COORDS'
      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
      : reliability.status === 'ESTIMATED / UNVERIFIED'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/40';

  if (!selectedPlot) {
    return (
      <Card padding="md" className="text-center py-14 space-y-2">
        <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {isRtl ? 'لا توجد قطعة أرض محددة للمعاينة الجغرافية' : 'No Plot Selected for GIS Inspection'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isRtl
            ? 'اختر مشروعاً من القائمة أو أضف مشروعاً جديداً لعرض إحداثيات قطعة الأرض والحدود الهندسية.'
            : 'Select or add a project to view plot coordinates and cadastral polygon geometry.'}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <Card padding="md" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{t.gisTitle}</h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">· EPSG:32640 / UTM 40N</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{t.gisSubtitle}</p>
          </div>
        </div>

        {/* Layer Toggle & Project Picker */}
        <div className="flex flex-wrap items-center gap-2.5">
          {projects.length > 0 && (
            <select
              value={activeTargetProject?.id || ''}
              onChange={(e) => handleSelectProjectPlot(e.target.value)}
              className="h-9 bg-white dark:bg-[#0E1729] border border-slate-300 dark:border-[#2B3B58] rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 px-3 focus:outline-none focus:border-[#B48A3E] max-w-[260px]"
            >
              <option value="">{isRtl ? 'اختر مشروعاً لمعاينة أرضه' : 'Select project plot'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({isRtl ? 'قطعة' : 'Plot'} {p.gisData.plotNumber})
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049]">
            <button
              onClick={() => setActiveLayer('cadastral')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeLayer === 'cadastral'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.layerVector}
            </button>
            <button
              onClick={() => setActiveLayer('satellite')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeLayer === 'satellite'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.layerSatellite}
            </button>
          </div>
        </div>
      </Card>

      {/* Main GIS Grid: Map Canvas + Plot Metadata Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive GIS Map Canvas */}
        <div className="lg:col-span-8 relative h-[560px] rounded-xl overflow-hidden border border-slate-200 dark:border-[#223049] bg-[#0B1220] flex flex-col justify-between p-4">
          {/* Cadastral Grid or Satellite Texture */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              activeLayer === 'satellite' ? 'opacity-85' : 'opacity-25'
            }`}
            style={{
              backgroundImage:
                activeLayer === 'satellite'
                  ? 'radial-gradient(circle at 50% 50%, #1e293b 10%, #0b1220 90%), repeating-linear-gradient(45deg, #131b26 0, #131b26 2px, #0b1220 2px, #0b1220 12px)'
                  : 'linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
              backgroundSize: activeLayer === 'satellite' ? 'cover' : '32px 32px',
            }}
          />

          {/* Map Top HUD */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 bg-[#111A2E]/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-[#263552] text-xs">
                <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                {reliability.hasValidCoords ? (
                  <span className="font-mono tabular-nums text-slate-200">
                    WGS84: {Number(selectedPlot.latitude).toFixed(5)}°N, {Number(selectedPlot.longitude).toFixed(5)}°E
                  </span>
                ) : (
                  <span className="font-mono text-rose-300">
                    {isRtl ? 'إحداثيات WGS84 غير مسجلة' : 'MISSING WGS84 COORDS'}
                  </span>
                )}
              </div>

              {utm && (
                <div className="flex items-center gap-2 bg-[#111A2E]/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-[#263552] text-xs">
                  <span className="font-mono tabular-nums text-cyan-300">
                    UTM 40N: E {utm.easting.toLocaleString()}m · N {utm.northing.toLocaleString()}m
                  </span>
                </div>
              )}
            </div>

            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold ${reliabilityBadgeClass}`}>
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              <span>{reliability.status}</span>
            </div>
          </div>

          {/* Dynamic Polygon Plot Geometry */}
          <div className="relative z-10 my-auto flex items-center justify-center">
            {svgGeometry && polyMetrics ? (
              <svg viewBox="0 0 500 360" className="w-full max-w-xl">
                {/* Boundary Polygon */}
                <polygon
                  points={svgGeometry.outerPointsStr}
                  fill="#064e3b"
                  fillOpacity="0.38"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Computed Setback Buildable Envelope */}
                {setbackResult?.fitsWithinPlot && svgGeometry.innerPointsStr && (
                  <polygon
                    points={svgGeometry.innerPointsStr}
                    fill="#0f766e"
                    fillOpacity="0.65"
                    stroke="#38bdf8"
                    strokeWidth="1.75"
                    strokeDasharray="6 3"
                    strokeLinejoin="round"
                  />
                )}

                {/* Polygon Edge Length Annotations (Computed in Meters) */}
                {svgGeometry.outerSvgPts.map((pt, idx) => {
                  const next = svgGeometry.outerSvgPts[(idx + 1) % svgGeometry.outerSvgPts.length];
                  const midX = (pt.sx + next.sx) / 2;
                  const midY = (pt.sy + next.sy) / 2;
                  const edgeLen = polyMetrics.edgeLengthsM[idx];
                  return (
                    <g key={`edge-${idx}`}>
                      <circle cx={pt.sx} cy={pt.sy} r="4" fill="#34d399" stroke="#0B1220" strokeWidth="1.5" />
                      <rect x={midX - 20} y={midY - 8} width="40" height="15" rx="3" fill="#0B1220" fillOpacity="0.85" />
                      <text
                        x={midX}
                        y={midY + 3}
                        textAnchor="middle"
                        fill="#a7f3d0"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {edgeLen}m
                      </text>
                    </g>
                  );
                })}

                {/* Center Labels */}
                <text
                  x={svgGeometry.center.sx}
                  y={svgGeometry.center.sy - 10}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13.5"
                  fontWeight="bold"
                >
                  {isRtl ? `قطعة #${selectedPlot.plotNumber}` : `Plot #${selectedPlot.plotNumber}`}
                </text>
                <text
                  x={svgGeometry.center.sx}
                  y={svgGeometry.center.sy + 8}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="10.5"
                  fontFamily="monospace"
                >
                  {polyMetrics.areaSqM.toLocaleString()} m² · {isRtl ? 'محيط' : 'Perim'} {polyMetrics.perimeterM} m
                </text>
                {setbackResult?.fitsWithinPlot ? (
                  <text
                    x={svgGeometry.center.sx}
                    y={svgGeometry.center.sy + 24}
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {isRtl ? 'المسطح الصافي' : 'Net Envelope'}: {setbackResult.netBuildableAreaSqM.toLocaleString()} m² ({setbackResult.coverageRatioPct}%)
                  </text>
                ) : (
                  <text
                    x={svgGeometry.center.sx}
                    y={svgGeometry.center.sy + 24}
                    textAnchor="middle"
                    fill="#fda4af"
                    fontSize="9.5"
                    fontWeight="bold"
                  >
                    {setbackResult?.requiresHumanReview
                      ? 'HUMAN REVIEW REQUIRED'
                      : isRtl
                      ? 'الارتدادات تتجاوز أبعاد المضلع'
                      : 'Setbacks exceed plot span'}
                  </text>
                )}

                {/* North Arrow */}
                <g transform="translate(460, 44)">
                  <circle cx="0" cy="0" r="15" fill="#0f172a" stroke="#64748b" />
                  <polygon points="0,-11 4.5,4 0,0 -4.5,4" fill="#ef4444" />
                  <polygon points="0,11 4.5,-4 0,0 -4.5,-4" fill="#94a3b8" />
                  <text x="0" y="-18" textAnchor="middle" fill="#ef4444" fontSize="9.5" fontWeight="bold">
                    N
                  </text>
                </g>
              </svg>
            ) : (
              <div className="max-w-md mx-auto p-6 rounded-xl bg-[#111A2E]/90 border border-amber-500/40 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="text-sm font-bold text-white">
                  {isRtl ? 'بيانات مضلع الكروكي غير متوفرة لهذه القطعة' : 'Plot Boundary Polygon Not Available'}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isRtl
                    ? 'لم يتم استلام إحداثيات وحدود هندسية (Boundary Vertices) لهذه القطعة من الكروكي بعد. لن يتم عرض مخطط افتراضي.'
                    : 'No verified boundary polygon vertices are stored for this plot yet. Synthetic geometry is disabled.'}
                </p>
              </div>
            )}
          </div>

          {/* Map Bottom Legend */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#111A2E]/90 backdrop-blur-sm border border-[#263552] text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-500/60 border border-emerald-400 inline-block" />
                <span className="text-slate-200">{isRtl ? 'حدود المضلع الفعلي' : 'Plot Polygon'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-teal-600/70 border border-sky-400 border-dashed inline-block" />
                <span className="text-slate-200">{isRtl ? 'حدود البناء بعد الارتدادات' : 'Buildable Envelope'}</span>
              </div>
            </div>

            <span className="text-slate-400 font-mono text-[11px] tabular-nums">
              {utm ? `Conv: ${utm.convergenceDeg}° · k=${utm.scaleFactor}` : 'EPSG:32640 (UTM Zone 40N)'}
            </span>
          </div>
        </div>

        {/* Right: Plot Metadata & Setback Rules Panel */}
        <div className="lg:col-span-4 space-y-4">
          {saveFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* Plot Information Card */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#223049] gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {isRtl ? 'بيانات سند الملكية والكروكي' : 'Title Deed & Survey Factsheet'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {reliability.labelAr}
                </p>
              </div>
              {activeTargetProject && !isEditingPlot && (
                <Button
                  variant="outline"
                  size="xs"
                  icon={<Edit3 className="w-3 h-3" />}
                  onClick={() => {
                    setDraftPlot(selectedPlot);
                    setIsEditingPlot(true);
                  }}
                >
                  {isRtl ? 'تعديل' : 'Edit'}
                </Button>
              )}
            </div>

            {isEditingPlot && draftPlot ? (
              <form onSubmit={handleSavePlotEdits} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label={isRtl ? 'رقم القطعة (Plot)' : 'Plot #'}
                    value={draftPlot.plotNumber}
                    onChange={(e) => setDraftPlot({ ...draftPlot, plotNumber: e.target.value })}
                    className="font-mono"
                  />
                  <Input
                    label={isRtl ? 'رقم الحوض (Basin)' : 'Basin #'}
                    value={draftPlot.basinNumber}
                    onChange={(e) => setDraftPlot({ ...draftPlot, basinNumber: e.target.value })}
                    className="font-mono"
                  />
                </div>

                <Input
                  label={isRtl ? 'المنطقة والقطاع' : 'Sector'}
                  value={draftPlot.sectorName}
                  onChange={(e) => setDraftPlot({ ...draftPlot, sectorName: e.target.value })}
                />

                <Input
                  label={isRtl ? 'الاستعمال التخطيطي (Zoning)' : 'Zoning'}
                  value={draftPlot.zoning}
                  onChange={(e) => setDraftPlot({ ...draftPlot, zoning: e.target.value })}
                />

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {isRtl ? 'مصدر الإحداثيات والموثوقية' : 'Coordinate Source & Provenance'}
                  </label>
                  <Select
                    value={draftPlot.coordinateSource || 'manual_entry'}
                    onChange={(e) =>
                      setDraftPlot({
                        ...draftPlot,
                        coordinateSource: e.target.value as GisCoordinateSource,
                      })
                    }
                  >
                    <option value="survey_croquis">{isRtl ? 'كروكي معتمد (دائرة التخطيط والمساحة)' : 'Official Survey Croquis'}</option>
                    <option value="municipality_gis">{isRtl ? 'بوابة نظم المعلومات الجغرافية للبلدية' : 'Municipality GIS Portal'}</option>
                    <option value="title_deed">{isRtl ? 'سند الملكية / الخارطة' : 'Title Deed Coordinates'}</option>
                    <option value="manual_entry">{isRtl ? 'إدخال يدوي' : 'Manual Entry'}</option>
                    <option value="unverified">{isRtl ? 'تقديري / غير مدقق' : 'Unverified / Estimated'}</option>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label={isRtl ? 'مساحة الأرض (قدم²)' : 'Plot Area (ft²)'}
                    type="number"
                    value={draftPlot.plotAreaSqFt}
                    onChange={(e) => setDraftPlot({ ...draftPlot, plotAreaSqFt: Number(e.target.value) })}
                    className="font-mono"
                  />
                  <Input
                    label={isRtl ? 'مساحة البناء BUA (قدم²)' : 'BUA (ft²)'}
                    type="number"
                    value={draftPlot.builtUpAreaSqFt}
                    onChange={(e) => setDraftPlot({ ...draftPlot, builtUpAreaSqFt: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label={isRtl ? 'خط العرض (Lat)' : 'Latitude'}
                    type="number"
                    step="0.00001"
                    value={draftPlot.latitude}
                    onChange={(e) => setDraftPlot({ ...draftPlot, latitude: Number(e.target.value) })}
                    className="font-mono"
                  />
                  <Input
                    label={isRtl ? 'خط الطول (Lon)' : 'Longitude'}
                    type="number"
                    step="0.00001"
                    value={draftPlot.longitude}
                    onChange={(e) => setDraftPlot({ ...draftPlot, longitude: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-[#223049]">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    {isRtl ? 'الارتدادات التنظيمية (متر)' : 'Statutory Setbacks (m)'}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <Input
                      label={isRtl ? 'أمامي' : 'Front'}
                      type="number"
                      step="0.5"
                      value={draftPlot.setbacks.front}
                      onChange={(e) =>
                        setDraftPlot({
                          ...draftPlot,
                          setbacks: { ...draftPlot.setbacks, front: Number(e.target.value) },
                        })
                      }
                      className="font-mono text-xs"
                    />
                    <Input
                      label={isRtl ? 'خلفي' : 'Rear'}
                      type="number"
                      step="0.5"
                      value={draftPlot.setbacks.rear}
                      onChange={(e) =>
                        setDraftPlot({
                          ...draftPlot,
                          setbacks: { ...draftPlot.setbacks, rear: Number(e.target.value) },
                        })
                      }
                      className="font-mono text-xs"
                    />
                    <Input
                      label={isRtl ? 'أيسر' : 'Left'}
                      type="number"
                      step="0.5"
                      value={draftPlot.setbacks.sideLeft}
                      onChange={(e) =>
                        setDraftPlot({
                          ...draftPlot,
                          setbacks: { ...draftPlot.setbacks, sideLeft: Number(e.target.value) },
                        })
                      }
                      className="font-mono text-xs"
                    />
                    <Input
                      label={isRtl ? 'أيمن' : 'Right'}
                      type="number"
                      step="0.5"
                      value={draftPlot.setbacks.sideRight}
                      onChange={(e) =>
                        setDraftPlot({
                          ...draftPlot,
                          setbacks: { ...draftPlot.setbacks, sideRight: Number(e.target.value) },
                        })
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setDraftPlot(selectedPlot);
                      setIsEditingPlot(false);
                    }}
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </Button>
                  <Button
                    type="submit"
                    variant="emerald"
                    size="sm"
                    loading={isSavingPlot}
                    icon={<Save className="w-3.5 h-3.5" />}
                  >
                    {isSavingPlot ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ للمشروع' : 'Save')}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#1E2B44] text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'رقم القطعة (Plot):' : 'Plot Number:'}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm">
                    {selectedPlot.plotNumber}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500 dark:text-slate-400">{isRtl ? 'رقم الحوض (Basin):' : 'Basin Number:'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                    {selectedPlot.basinNumber}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 gap-3">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">{isRtl ? 'المنطقة والقطاع:' : 'Sector:'}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 text-end">
                    {selectedPlot.sectorName}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 gap-3">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">{isRtl ? 'الاستعمال التخطيطي:' : 'Zoning:'}</span>
                  <span className="font-bold text-[#9C742E] dark:text-[#C9A24D] text-end">{selectedPlot.zoning}</span>
                </div>

                <div className="flex items-center justify-between py-2 gap-3">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">{isRtl ? 'مساحة الأرض المسجلة:' : 'Recorded Plot Area:'}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums text-end">
                    {selectedPlot.plotAreaSqFt.toLocaleString()} قدم² ({selectedPlot.plotAreaSqM} م²)
                  </span>
                </div>

                {polyMetrics && (
                  <div className="flex items-center justify-between py-2 gap-3">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">{isRtl ? 'مساحة المضلع المحسوبة:' : 'Computed Polygon:'}</span>
                    <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 tabular-nums text-end">
                      {polyMetrics.areaSqM.toLocaleString()} م² (محيط {polyMetrics.perimeterM} م)
                    </span>
                  </div>
                )}

                {utm && (
                  <div className="flex items-center justify-between py-2 gap-3">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">UTM Zone 40N:</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums text-end">
                      E {utm.easting} / N {utm.northing}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 gap-3">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">{isRtl ? 'مساحة البناء المقترحة (BUA):' : 'Proposed BUA:'}</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums text-end">
                    {selectedPlot.builtUpAreaSqFt.toLocaleString()} قدم²
                  </span>
                </div>
              </div>
            )}
          </Card>

          {/* Statutory Setbacks Card */}
          <Card padding="md" className="space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#B48A3E] dark:text-[#C9A24D]" />
              <span>{t.setbacksTitle} ({isRtl ? 'كود البناء المعتمد' : 'Building Code'})</span>
            </h4>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-center">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">{t.frontSetback}</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                  {selectedPlot.setbacks.front} م
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-center">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">{t.rearSetback}</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                  {selectedPlot.setbacks.rear} م
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-center">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  {isRtl ? 'الارتداد الجانبي الأيسر' : 'Left Side Setback'}
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                  {selectedPlot.setbacks.sideLeft} م
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0E1729] border border-slate-200 dark:border-[#223049] text-center">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  {isRtl ? 'الارتداد الجانبي الأيمن' : 'Right Side Setback'}
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                  {selectedPlot.setbacks.sideRight} م
                </div>
              </div>
            </div>

            {setbackResult?.requiresHumanReview && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-[11px] space-y-1">
                <div className="font-mono font-bold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>HUMAN REVIEW REQUIRED</span>
                </div>
                <p className="leading-relaxed">
                  {isRtl ? setbackResult.reviewReasonAr : setbackResult.reviewReasonEn}
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
