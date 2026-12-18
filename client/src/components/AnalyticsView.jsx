import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Database,
  RefreshCw,
  MapPin,
  Sparkles,
  Search,
  Calendar,
} from 'lucide-react';

function PriceForecastChart({ history = [], forecast = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const points = useMemo(() => {
    const histPts = history.map((h) => ({
      label: h.month,
      price: h.price,
      low: h.price,
      high: h.price,
      type: 'history',
    }));
    const forePts = forecast.map((f) => ({
      label: f.month,
      price: f.predicted_price,
      low: f.lower_bound,
      high: f.upper_bound,
      type: 'forecast',
    }));
    return [...histPts, ...forePts];
  }, [history, forecast]);

  if (points.length < 2) return null;

  const width = 760;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 42, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = points.flatMap((p) => [p.low, p.high, p.price]);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const margin = Math.max((rawMax - rawMin) * 0.18, 50);
  const minY = Math.max(0, rawMin - margin);
  const maxY = rawMax + margin;

  const getX = (i) => pad.left + (i / (points.length - 1)) * plotW;
  const getY = (val) => pad.top + ((maxY - val) / (maxY - minY || 1)) * plotH;

  const splitIndex = Math.max(0, history.length - 1);

  const histPath = points
    .slice(0, splitIndex + 1)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.price).toFixed(1)}`)
    .join(' ');

  const forePoints = points.slice(splitIndex);
  const forePath = forePoints
    .map((p, offset) => {
      const idx = splitIndex + offset;
      return `${offset === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.price).toFixed(1)}`;
    })
    .join(' ');

  // Confidence band polygon for forecast segment
  const upperCoords = forePoints.map((p, offset) => `${getX(splitIndex + offset).toFixed(1)},${getY(p.high).toFixed(1)}`);
  const lowerCoords = [...forePoints]
    .reverse()
    .map((p, revOffset) => {
      const idx = splitIndex + (forePoints.length - 1 - revOffset);
      return `${getX(idx).toFixed(1)},${getY(p.low).toFixed(1)}`;
    });
  const bandPoints = [...upperCoords, ...lowerCoords].join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {/* Horizontal Grid Lines */}
        {yTicks.map((tick, i) => {
          const y = getY(tick);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-semibold"
              >
                ₹{Math.round(tick).toLocaleString('en-IN')}
              </text>
            </g>
          );
        })}

        {/* Vertical divider at current month */}
        <line
          x1={getX(splitIndex)}
          y1={pad.top}
          x2={getX(splitIndex)}
          y2={height - pad.bottom}
          stroke="#94a3b8"
          strokeDasharray="3 3"
          strokeWidth="1.2"
        />

        {/* Confidence Band */}
        {forePoints.length > 1 && (
          <polygon points={bandPoints} fill="rgba(217, 119, 6, 0.14)" />
        )}

        {/* Historical Line */}
        <path d={histPath} fill="none" stroke="#1c5220" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Forecast Line */}
        <path
          d={forePath}
          fill="none"
          stroke="#d97706"
          strokeWidth="3"
          strokeDasharray="6 5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data Dots & Hover Targets */}
        {points.map((p, i) => {
          const cx = getX(i);
          const cy = getY(p.price);
          const isForecast = p.type === 'forecast';
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cy} r="14" fill="transparent" />
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 6.5 : 4.5}
                fill={isForecast ? '#d97706' : '#1c5220'}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={cx}
                y={height - pad.bottom + 20}
                textAnchor="middle"
                className={`text-[10px] font-bold ${
                  isHovered ? 'fill-slate-900' : 'fill-slate-500'
                }`}
              >
                {p.label.split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Legend & Interactive Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-2 pt-3 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3 h-1 bg-agri-700 rounded-full inline-block" /> Historical Price
          </span>
          <span className="flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-3 h-1 bg-earth-500 rounded-full inline-block" /> AI Forecast
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-slate-500">
            <span className="w-3 h-3 bg-earth-500/20 rounded inline-block" /> Confidence Band
          </span>
        </div>

        {activePoint ? (
          <div className="bg-slate-900 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-2">
            <span>{activePoint.label}:</span>
            <span className="text-emerald-300">₹{activePoint.price.toLocaleString('en-IN')}/qtl</span>
            {activePoint.type === 'forecast' && (
              <span className="text-slate-300 text-[11px]">
                (₹{Math.round(activePoint.low)}–₹{Math.round(activePoint.high)})
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-400 font-medium">Hover over any month point for price breakdown</span>
        )}
      </div>
    </div>
  );
}

export default function AnalyticsView({
  marketData,
  predictCrop,
  predictionResult,
  forecastMonths,
  onSelectCrop,
  onChangeMonths,
  onRefreshMarket,
  refreshing,
}) {
  const [mandiFilter, setMandiFilter] = useState('');

  const filteredMandiCrops = useMemo(() => {
    const crops = marketData?.crops || [];
    const q = mandiFilter.trim().toLowerCase();
    if (!q) return crops;
    return crops.filter(
      (c) => c.crop.toLowerCase().includes(q) || c.mandi.toLowerCase().includes(q)
    );
  }, [marketData, mandiFilter]);

  const selectableCrops = useMemo(() => {
    if (marketData?.crops?.length) return marketData.crops.map((c) => c.crop);
    return ['Wheat (Lokwan)', 'Basmati Rice', 'Red Onion', 'Alphonso Mango', 'Soyabean'];
  }, [marketData]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-agri-950 via-agri-900 to-slate-900 text-white rounded-3xl p-7 sm:p-9 shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="bg-earth-500/20 text-earth-200 border border-earth-400/30 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> APMC Mandi Intelligence & Scikit-Learn Forecast
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">
              Transparent Agricultural Market Intelligence
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Compare live regional mandi rates with our Python Linear Regression price-projection engine to decide when to harvest, store, or sell directly.
            </p>
          </div>
          <button
            onClick={onRefreshMarket}
            disabled={refreshing}
            className="self-start lg:self-center bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Syncing Mandis...' : 'Refresh Mandi Feed'}
          </button>
        </div>
      </div>

      {/* Live Mandi Prices Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-900">Today's Live Mandi Prices</h3>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {marketData && (
                <span className="text-xs font-bold bg-agri-100 text-agri-800 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" /> {marketData.source} • {marketData.updated_at}
                </span>
              )}
            </div>
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter crop or mandi..."
              value={mandiFilter}
              onChange={(e) => setMandiFilter(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-agri-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredMandiCrops.map((item, idx) => {
            const isSelected = predictCrop === item.crop;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectCrop(item.crop)}
                className={`text-left bg-white rounded-3xl border p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-agri-500 ring-2 ring-agri-500/20'
                    : 'border-slate-200/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-agri-600 shrink-0" />
                      <span className="truncate">{item.mandi}</span>
                    </span>
                    <span
                      className={`text-[11px] font-extrabold px-2 py-1 rounded-full flex items-center gap-1 shrink-0 ${
                        item.trend === 'up'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      <TrendingUp
                        className={`w-3 h-3 ${item.trend === 'down' ? 'rotate-180' : ''}`}
                      />
                      {item.change_pct > 0 ? `+${item.change_pct}%` : `${item.change_pct}%`}
                    </span>
                  </div>
                  <h4 className="text-base font-black text-slate-900">{item.crop}</h4>
                  <div className="text-[11px] text-slate-400 font-semibold mt-0.5">
                    Model confidence: {item.confidence}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 font-semibold">Current Rate</div>
                    <div className="text-xl font-black text-slate-900">
                      ₹{item.current_price.toLocaleString('en-IN')}
                      <span className="text-[11px] font-medium text-slate-500"> /{item.unit}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400 font-semibold">30d Forecast</div>
                    <div className="text-base font-extrabold text-agri-600">
                      ₹{item.predicted_next_month.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* AI Price Prediction Engine */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold text-agri-700 bg-agri-50 border border-agri-200/70 px-3 py-1 rounded-full uppercase tracking-wider">
              Scikit-Learn Time-Series Regression
            </span>
            <h3 className="text-2xl font-black text-slate-900 mt-2">
              Crop Price Forecasting Engine
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Click any mandi card above or choose a crop below to inspect historical & projected mandi prices.
            </p>
          </div>

          {/* Horizon Selector */}
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl self-start">
            <span className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Horizon:
            </span>
            {[3, 4, 6].map((m) => (
              <button
                key={m}
                onClick={() => onChangeMonths(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                  forecastMonths === m
                    ? 'bg-white text-agri-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m} Months
              </button>
            ))}
          </div>
        </div>

        {/* Crop Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {selectableCrops.map((crop) => (
            <button
              key={crop}
              onClick={() => onSelectCrop(crop)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                predictCrop === crop
                  ? 'bg-agri-600 text-white shadow-md shadow-agri-600/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {crop}
            </button>
          ))}
        </div>

        {predictionResult && (
          <div className="bg-slate-50/80 rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-6">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-slate-200">
              <div>
                <h4 className="text-xl font-black text-slate-900">
                  {predictionResult.crop} — Price Trajectory
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Anchor Mandi: <span className="font-bold text-slate-700">{predictionResult.mandi}</span> • Current Base: ₹{predictionResult.base_price.toLocaleString('en-IN')} {predictionResult.unit}
                </p>
              </div>
              <div className="bg-agri-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold max-w-xl leading-relaxed shadow-sm">
                💡 {predictionResult.recommendation}
              </div>
            </div>

            {/* Interactive SVG Chart */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
              <PriceForecastChart
                history={predictionResult.history}
                forecast={predictionResult.forecast}
              />
            </div>

            {/* Forecast Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {predictionResult.forecast.map((f, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm"
                >
                  <div className="text-xs font-bold text-slate-500 mb-1">{f.month}</div>
                  <div className="text-2xl font-black text-agri-700 mb-2">
                    ₹{f.predicted_price.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-slate-500 flex justify-between pt-2 border-t border-slate-100">
                    <span>Low: ₹{Math.round(f.lower_bound).toLocaleString('en-IN')}</span>
                    <span>High: ₹{Math.round(f.upper_bound).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
