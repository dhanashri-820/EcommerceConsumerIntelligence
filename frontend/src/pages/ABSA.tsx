import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { GlassCard } from '../components/GlassCard';
import { AspectRadar } from '../components/AspectRadar';
import { AspectPolarityBars } from '../components/AspectPolarityBars';
import { exportToCsv, exportToJson } from '../lib/export';
import { AlertCircle, RefreshCw, Compass, Sliders, Download } from 'lucide-react';

export const ABSA: React.FC = () => {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['aspects'],
    queryFn: () => api.getAspectsSummary(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-72 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-96 bg-white rounded-xl border border-slate-200" />
          <div className="h-96 bg-white rounded-xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <GlassCard glow="red" className="p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-6 h-6 text-rose-600" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-2">Failed to load aspect summary</h3>
        <p className="text-xs text-rose-600 font-mono mb-6">
          {error instanceof Error ? error.message : 'Backend connection error at /api/aspects/summary'}
        </p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-xs font-mono font-semibold transition-all shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Connection</span>
        </button>
      </GlassCard>
    );
  }

  // Calculate total aspect mentions
  const totalMentions = data.reduce((acc, curr) => acc + curr.positive + curr.neutral + curr.negative, 0);

  return (
    <div className="space-y-8 animate-fadeUp">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs uppercase tracking-wider text-indigo-600 font-semibold mb-1 flex items-center gap-2">
            <span>Aspect-Based Sentiment Analysis</span>
            {isFetching && (
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin inline" />
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <span>Aspect Radar & Polarity</span>
            <span className="text-xs font-mono font-normal px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700">
              6 Core Product Dimensions
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            onClick={() => exportToCsv('Aspect_Sentiment_Breakdown.csv', data)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => exportToJson('Aspect_Sentiment_Full.json', data)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-600" />
            <span>Export JSON</span>
          </button>
          <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shadow-sm">
            Total Mentions: <strong className="text-slate-800">{totalMentions.toLocaleString()}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Multi-Clause ABSA</span>
          </div>
        </div>
      </div>

      {/* 2-column Grid (lg:grid-cols-2) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart Card */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
                  Hexagonal Multi-Axis Radar
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Aspect Sentiment Coverage
                </h3>
              </div>
              <Compass className="w-5 h-5 text-indigo-600" />
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Visualizes relative strength of positive sentiment across Quality, Price, Delivery, Durability, Design, and Usability.
            </p>
          </div>

          <AspectRadar aspects={data} height={340} />

          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>Grid Rings: 25% · 50% · 75% · 100%</span>
            <span className="text-indigo-600 font-medium">Transformer Clause Extraction</span>
          </div>
        </GlassCard>

        {/* Polarity Distribution Card */}
        <GlassCard className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
                  Polarity Breakdown
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Aspect Polarity Distribution
                </h3>
              </div>
              <Sliders className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Positive (emerald), neutral (amber), and negative (rose) distributions per extracted aspect with exact percentage ratios.
            </p>

            <AspectPolarityBars aspects={data} />
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>Ratios: Pos % / Neu % / Neg %</span>
            <span className="text-emerald-600 font-semibold">Usability & Design Lead Praise</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
