import React, { useState, useMemo } from 'react';
import { BoothResult } from '../types/narsapur';
import { CANDIDATE_NAMES, CANDIDATE_PARTIES, MANDAL_COLORS } from '../data/narsapurData';
import { Map, RefreshCw, Info, Layers, Compass, ZoomIn, ZoomOut } from 'lucide-react';

// Convex Hull algorithm (Monotone Chain)
function getConvexHull(points: { x: number; y: number }[]): { x: number; y: number }[] {
  if (points.length < 3) return points;

  // Sort by x, then by y
  const sorted = [...points].sort((a, b) => {
    if (a.x !== b.x) return a.x - b.x;
    return a.y - b.y;
  });

  const crossProduct = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  };

  const lower: { x: number; y: number }[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && crossProduct(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: { x: number; y: number }[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && crossProduct(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

interface ConstituencyMapProps {
  booths: BoothResult[];
  selectedMandal: string | null;
  onSelectMandal: (mandal: string | null) => void;
  selectedBooth: BoothResult | null;
  onSelectBooth: (booth: BoothResult | null) => void;
}

type MapColorTheme = 'party' | 'margin' | 'turnout' | 'mandal';

export default function ConstituencyMap({
  booths,
  selectedMandal,
  onSelectMandal,
  selectedBooth,
  onSelectBooth
}: ConstituencyMapProps) {
  const [hoveredBooth, setHoveredBooth] = useState<BoothResult | null>(null);
  const [hoveredMandalName, setHoveredMandalName] = useState<string | null>(null);
  const [colorTheme, setColorTheme] = useState<MapColorTheme>('party');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [mapMode, setMapMode] = useState<'svg' | 'google'>('svg');

  // Filter out booths that have invalid or empty lat/lng
  const coordinateBooths = useMemo(() => {
    return booths.filter(b => b.latitude !== null && b.longitude !== null);
  }, [booths]);

  // Find geographic bounds to scale on a 500x500 canvas
  const bounds = useMemo(() => {
    if (coordinateBooths.length === 0) {
      return { minLat: 17.8, maxLat: 18.2, minLng: 78.1, maxLng: 78.4 };
    }
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    coordinateBooths.forEach(b => {
      if (b.latitude! < minLat) minLat = b.latitude!;
      if (b.latitude! > maxLat) maxLat = b.latitude!;
      if (b.longitude! < minLng) minLng = b.longitude!;
      if (b.longitude! > maxLng) maxLng = b.longitude!;
    });

    // Add some padding to bounds so dots aren't clipped at edges
    const latPadding = (maxLat - minLat) * 0.08 || 0.01;
    const lngPadding = (maxLng - minLng) * 0.08 || 0.01;

    return {
      minLat: minLat - latPadding,
      maxLat: maxLat + latPadding,
      minLng: minLng - lngPadding,
      maxLng: maxLng + lngPadding
    };
  }, [coordinateBooths]);

  // Map Width/Height
  const width = 450;
  const height = 450;
  const padding = 25;

  // Project lat/lng to SVG space
  const projectPoint = (lat: number, lng: number) => {
    const x = padding + ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * (width - 2 * padding);
    // Invert Y axis because SVG starts at top-left
    const y = height - padding - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (height - 2 * padding);
    return { x, y };
  };

  // Group projected points by Mandal and calculate convex hulls
  const mandalPolygons = useMemo<Record<string, { x: number; y: number }[]>>(() => {
    const groups: Record<string, { x: number; y: number }[]> = {};
    coordinateBooths.forEach(booth => {
      const mandalName = booth.mandal.toUpperCase();
      if (!groups[mandalName]) {
        groups[mandalName] = [];
      }
      groups[mandalName].push(projectPoint(booth.latitude!, booth.longitude!));
    });

    const hulls: Record<string, { x: number; y: number }[]> = {};
    Object.entries(groups).forEach(([mandal, pts]) => {
      hulls[mandal] = getConvexHull(pts);
    });

    return hulls;
  }, [coordinateBooths, bounds]);

  // Calculate centroid for each Mandal's points
  const mandalCentroids = useMemo<Record<string, { x: number; y: number }>>(() => {
    const centroids: Record<string, { x: number; y: number }> = {};
    const groups: Record<string, { x: number; y: number }[]> = {};
    coordinateBooths.forEach(booth => {
      const mandalName = booth.mandal.toUpperCase();
      if (!groups[mandalName]) groups[mandalName] = [];
      groups[mandalName].push(projectPoint(booth.latitude!, booth.longitude!));
    });

    Object.entries(groups).forEach(([mandal, pts]) => {
      if (pts.length === 0) return;
      const sumX = pts.reduce((sum, p) => sum + p.x, 0);
      const sumY = pts.reduce((sum, p) => sum + p.y, 0);
      centroids[mandal] = { x: sumX / pts.length, y: sumY / pts.length };
    });

    return centroids;
  }, [coordinateBooths, bounds]);

  // Get color for a booth based on selected theme
  const getBoothColor = (booth: BoothResult) => {
    if (colorTheme === 'mandal') {
      return MANDAL_COLORS[booth.mandal.toUpperCase()] || '#94A3B8';
    }

    if (colorTheme === 'party') {
      return CANDIDATE_PARTIES[booth.winner]?.color || '#9CA3AF';
    }

    if (colorTheme === 'margin') {
      // Scale margin intensity
      const margin = booth.margin;
      if (margin > 300) return '#1E3A8A'; // Deep blue for high margin
      if (margin > 150) return '#3B82F6'; // Medium blue
      if (margin > 50) return '#93C5FD';  // Light blue
      return '#FCA5A5'; // Red for extremely close fights
    }

    if (colorTheme === 'turnout') {
      // We calculate voter turnout estimation based on totalValidVotes / average
      // Let's use a dummy turnout color based on total votes cast
      const totalVotes = booth.totalVotesCast;
      if (totalVotes > 800) return '#065F46'; // High turnout
      if (totalVotes > 500) return '#10B981'; // Medium high
      if (totalVotes > 300) return '#6EE7B7'; // Medium
      return '#FCD34D'; // Lower
    }

    return '#94A3B8';
  };

  // Reset zoom & pan
  const handleResetMap = () => {
    setZoomLevel(1);
    setPanX(0);
    setPanY(0);
    onSelectMandal(null);
    onSelectBooth(null);
  };

  const handleZoom = (factor: number) => {
    setZoomLevel(prev => Math.max(1, Math.min(6, prev * factor)));
  };

  return (
    <div id="constituency-map-container" className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm h-full flex flex-col justify-between">
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Map className="w-5 h-5 text-slate-700" />
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Booth-Level Map</h3>
              <p className="text-[11px] text-slate-400">Geospatial scatter of 300+ polling stations</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Map Mode Selector */}
            <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 flex items-center shrink-0">
              <button
                onClick={() => setMapMode('svg')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${mapMode === 'svg' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Territory
              </button>
              <button
                onClick={() => setMapMode('google')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${mapMode === 'google' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Google Map
              </button>
            </div>

            {(selectedMandal || selectedBooth || zoomLevel !== 1) && (
              <button
                id="clear-map-filter-btn"
                onClick={handleResetMap}
                className="flex items-center gap-1.5 text-xs font-semibold text-pink-600 hover:text-pink-700 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Map Style/Theme Selectors */}
        <div className="flex items-center gap-2 border-t border-slate-50 pt-2 text-[10px] font-semibold text-slate-500">
          <Layers className="w-3.5 h-3.5" />
          <span>Theme:</span>
          <button
            onClick={() => setColorTheme('party')}
            className={`px-2 py-0.5 rounded transition ${colorTheme === 'party' ? 'bg-pink-100 text-pink-700 font-bold' : 'hover:bg-slate-100'}`}
          >
            Contesting Lead
          </button>
          <button
            onClick={() => setColorTheme('mandal')}
            className={`px-2 py-0.5 rounded transition ${colorTheme === 'mandal' ? 'bg-indigo-100 text-indigo-700 font-bold' : 'hover:bg-slate-100'}`}
          >
            Mandal Territory
          </button>
          <button
            onClick={() => setColorTheme('margin')}
            className={`px-2 py-0.5 rounded transition ${colorTheme === 'margin' ? 'bg-blue-100 text-blue-700 font-bold' : 'hover:bg-slate-100'}`}
          >
            Lead Margin
          </button>
          <button
            onClick={() => setColorTheme('turnout')}
            className={`px-2 py-0.5 rounded transition ${colorTheme === 'turnout' ? 'bg-emerald-100 text-emerald-700 font-bold' : 'hover:bg-slate-100'}`}
          >
            Turnout Size
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center bg-slate-950 border border-slate-900 rounded-lg overflow-hidden h-[410px]">
        {mapMode === 'google' ? (
          <div className="w-full h-full relative bg-slate-950">
            <iframe
              title="Constituency Google Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer"
              src={
                selectedBooth?.latitude
                  ? `https://maps.google.com/maps?q=${selectedBooth.latitude},${selectedBooth.longitude}&t=k&z=16&ie=UTF8&iwloc=&output=embed`
                  : selectedMandal
                    ? `https://maps.google.com/maps?q=${selectedMandal}+Mandal,Medak,Telangana&t=k&z=12&ie=UTF8&iwloc=&output=embed`
                    : `https://maps.google.com/maps?q=Narsapur,Medak,Telangana&t=k&z=11&ie=UTF8&iwloc=&output=embed`
              }
            />
            
            {/* Real-time floating overlay with context */}
            <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-sm border border-slate-800/80 rounded p-2.5 text-[10px] text-slate-300 max-w-[220px] pointer-events-none shadow-lg flex flex-col gap-1">
              <span className="font-extrabold text-pink-500 uppercase tracking-wider block text-[9px]">Google Maps Active</span>
              {selectedBooth ? (
                <div>
                  <p className="font-bold text-white text-xs truncate">{selectedBooth.stationName}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Mandal: {selectedBooth.mandal}</p>
                  <p className="text-[9px] text-slate-500 font-mono mt-0.5">Winner: {CANDIDATE_NAMES[selectedBooth.winner]} ({CANDIDATE_PARTIES[selectedBooth.winner]?.party})</p>
                </div>
              ) : selectedMandal ? (
                <div>
                  <p className="font-bold text-white text-xs">Mandal: {selectedMandal}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Showing general territory. Select any booth on the right to pinpoint its exact location.</p>
                </div>
              ) : (
                <p className="text-slate-400">Showing Narsapur Assembly Constituency. Select a polling station on the right to fly to its coordinates.</p>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Latitude Longitude Compass */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-sm border border-slate-800/80 rounded px-2 py-1 text-[10px] text-slate-400 font-mono select-none">
              <Compass className="w-3.5 h-3.5 text-slate-500 animate-pulse" />
              <span>Medak District, TS</span>
            </div>

            {/* Zoom Controls */}
            <div className="absolute bottom-3 right-3 flex flex-col gap-1 z-10">
              <button
                onClick={() => handleZoom(1.3)}
                className="p-1.5 bg-slate-900/95 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded transition cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleZoom(0.7)}
                className="p-1.5 bg-slate-900/95 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded transition cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            {/* Legend */}
            {colorTheme === 'party' && (
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 bg-slate-900/80 backdrop-blur-sm border border-slate-800/80 rounded p-1.5 text-[9px] text-slate-300 select-none">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF007F]" />
                  <span className="font-semibold">🚗 BRS Lead</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#138808]" />
                  <span className="font-semibold">✋ INC Lead</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF9933]" />
                  <span className="font-semibold">🪷 BJP Lead</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#9CA3AF]" />
                  <span className="font-semibold">👤 IND / Others</span>
                </div>
              </div>
            )}

            {colorTheme === 'mandal' && (
              <div className="absolute top-3 left-3 flex flex-col gap-0.5 bg-slate-900/80 backdrop-blur-sm border border-slate-800/80 rounded p-1.5 text-[8px] text-slate-300 select-none max-h-[140px] overflow-y-auto w-28">
                <div className="font-bold text-[9px] text-white border-b border-slate-800 pb-0.5 mb-1">Mandal Key</div>
                {Object.entries(MANDAL_COLORS).map(([mName, mColor]) => {
                  if (mName === "UNKNOWN MANDAL") return null;
                  return (
                    <div key={mName} className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: mColor }} />
                      <span className="truncate uppercase">{mName.toLowerCase()}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Map Canvas Frame */}
            <svg
              id="constituency-svg"
              viewBox={`0 0 ${width} ${height}`}
              className="w-full max-w-[420px] h-auto drop-shadow-sm select-none transition-transform duration-300"
              style={{
                transform: `scale(${zoomLevel}) translate(${panX}px, ${panY}px)`,
              }}
            >
              {/* Subtle Grid Lines */}
              <g stroke="#ffffff" strokeWidth="0.15" strokeDasharray="3,3" opacity="0.3">
                <line x1="50" y1="0" x2="50" y2={height} />
                <line x1="150" y1="0" x2="150" y2={height} />
                <line x1="250" y1="0" x2="250" y2={height} />
                <line x1="350" y1="0" x2="350" y2={height} />
                <line x1="0" y1="50" x2={width} y2="50" />
                <line x1="0" y1="150" x2={width} y2="150" />
                <line x1="0" y1="250" x2={width} y2="250" />
                <line x1="0" y1="350" x2={width} y2="350" />
              </g>

              {/* Mandal Boundary Shapes (Convex Hulls) */}
              <g id="mandal-polygons">
                {Object.entries(mandalPolygons).map(([mandalName, hullPointsValue]) => {
                  const hullPoints = hullPointsValue as { x: number; y: number }[];
                  if (hullPoints.length < 3) return null;
                  const pointsStr = hullPoints.map(p => `${p.x},${p.y}`).join(' ');
                  const isSelected = selectedMandal !== null && mandalName === selectedMandal.toUpperCase();
                  const isHovered = hoveredMandalName !== null && mandalName === hoveredMandalName.toUpperCase();
                  const isAnySelected = selectedMandal !== null;

                  const fillCol = MANDAL_COLORS[mandalName] || '#cbd5e1';
                  const strokeCol = MANDAL_COLORS[mandalName] || '#94a3b8';

                  return (
                    <polygon
                      key={`hull-${mandalName}`}
                      points={pointsStr}
                      fill={fillCol}
                      stroke={strokeCol}
                      strokeWidth={isSelected || isHovered ? 2.5 : 1.25}
                      strokeDasharray={mandalName === "UNKNOWN MANDAL" ? "3,3" : undefined}
                      fillOpacity={isSelected ? 0.35 : isHovered ? 0.25 : isAnySelected ? 0.05 : 0.16}
                      strokeOpacity={isSelected ? 0.95 : isHovered ? 0.85 : isAnySelected ? 0.15 : 0.45}
                      className="transition-all duration-300 cursor-pointer"
                      onClick={() => {
                        onSelectMandal(selectedMandal === mandalName ? null : mandalName);
                        onSelectBooth(null);
                      }}
                      onMouseEnter={() => setHoveredMandalName(mandalName)}
                      onMouseLeave={() => setHoveredMandalName(null)}
                    />
                  );
                })}
              </g>

              {/* Mandal Centroid Labels */}
              <g id="mandal-labels" className="pointer-events-none">
                {Object.entries(mandalCentroids).map(([mandalName, centroidValue]) => {
                  if (mandalName === "UNKNOWN MANDAL") return null;
                  const centroid = centroidValue as { x: number; y: number };
                  const isSelected = selectedMandal !== null && mandalName === selectedMandal.toUpperCase();
                  const isHovered = hoveredMandalName !== null && mandalName === hoveredMandalName.toUpperCase();
                  const isAnySelected = selectedMandal !== null;
                  const opacity = isAnySelected ? (isSelected ? 1.0 : 0.15) : (hoveredMandalName ? (isHovered ? 1.0 : 0.4) : 0.85);

                  return (
                    <g key={`label-${mandalName}`} opacity={opacity} className="transition-opacity duration-300">
                      <text
                        x={centroid.x}
                        y={centroid.y}
                        textAnchor="middle"
                        className="font-sans font-black text-[9px] uppercase tracking-wider select-none fill-slate-950 stroke-slate-950 stroke-[3.5px] paint-order-stroke opacity-90"
                      >
                        {mandalName}
                      </text>
                      <text
                        x={centroid.x}
                        y={centroid.y}
                        textAnchor="middle"
                        className="font-sans font-black text-[9px] uppercase tracking-wider select-none fill-white"
                      >
                        {mandalName}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Polling Booth Markers */}
              <g id="booths-dots">
                {coordinateBooths.map((booth) => {
                  const { x, y } = projectPoint(booth.latitude!, booth.longitude!);
                  const isSelected = selectedBooth?.boothNo === booth.boothNo;
                  const isMandalSelected = selectedMandal !== null && booth.mandal === selectedMandal.toUpperCase();
                  const isAnySelected = selectedMandal !== null || selectedBooth !== null;
                  
                  const isHovered = hoveredBooth?.boothNo === booth.boothNo;

                  // Color determination
                  const baseColor = getBoothColor(booth);
                  let fillStyle = baseColor;
                  let opacity = 0.85;
                  let radius = isHovered ? 6 : isSelected ? 8 : 4;
                  let strokeStyle = "none";
                  let strokeWidth = 0;

                  if (isAnySelected) {
                    if (isSelected) {
                      fillStyle = baseColor;
                      opacity = 1;
                      radius = 8;
                      strokeStyle = "#ffffff";
                      strokeWidth = 1.5;
                    } else if (isMandalSelected) {
                      fillStyle = baseColor;
                      opacity = 0.9;
                      radius = isHovered ? 6 : 4.5;
                    } else {
                      opacity = 0.15; // Fade out unselected
                      radius = 2.5;
                    }
                  } else if (isHovered) {
                    radius = 6;
                    strokeStyle = "#ffffff";
                    strokeWidth = 1;
                  }

                  return (
                    <circle
                      key={booth.boothNo}
                      cx={x}
                      cy={y}
                      r={radius}
                      fill={fillStyle}
                      opacity={opacity}
                      stroke={strokeStyle}
                      strokeWidth={strokeWidth}
                      className="transition-all duration-200 cursor-pointer hover:scale-125"
                      onClick={() => {
                        onSelectBooth(booth);
                        onSelectMandal(booth.mandal);
                      }}
                      onMouseEnter={() => setHoveredBooth(booth)}
                      onMouseLeave={() => setHoveredBooth(null)}
                    />
                  );
                })}
              </g>
            </svg>

            {/* Hover / Tooltip info overlay */}
            <div id="map-tooltip" className="absolute bottom-3 left-3 right-3 bg-slate-900/95 backdrop-blur-sm border border-slate-800 rounded-lg p-2.5 shadow-xl text-xs transition-opacity duration-200">
              {hoveredBooth || selectedBooth ? (
                (() => {
                  const b = hoveredBooth || selectedBooth;
                  if (!b) return null;
                  const winnerParty = CANDIDATE_PARTIES[b.winner];
                  return (
                    <div className="flex justify-between items-center text-slate-300">
                      <div className="pr-4">
                        <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
                          <span>Booth #{b.boothNo}</span>
                          <span className="text-[9px] font-normal px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                            {b.mandal}
                          </span>
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[210px]" title={b.stationName}>
                          {b.stationName}
                        </p>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">
                          Winner: <strong style={{ color: winnerParty?.color || '#FF007F' }}>{CANDIDATE_NAMES[b.winner]} ({winnerParty?.party})</strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0 border-l border-slate-800 pl-3">
                        <p className="text-[9px] text-slate-400">Lead Margin</p>
                        <p className="font-black text-sm" style={{ color: winnerParty?.color || '#FF007F' }}>
                          +{b.margin}
                        </p>
                        <p className="text-[9px] text-slate-500 font-mono">{b.totalVotesCast} votes cast</p>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-slate-500 flex items-center gap-1.5 justify-center py-0.5">
                  <Info className="w-3.5 h-3.5 text-slate-600" />
                  <span>Hover dots to inspect, click to isolate Mandal / Booth details.</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
