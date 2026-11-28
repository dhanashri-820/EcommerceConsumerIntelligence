import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { GlassCard } from '../components/GlassCard';
import { InsightCard } from '../components/InsightCard';
import { WordCloudVisualizer } from '../components/WordCloudVisualizer';
import { exportToCsv, exportToJson } from '../lib/export';
import {
  AlertCircle,
  RefreshCw,
  MessageSquareQuote,
  Sparkles,
  Download,
} from 'lucide-react';

export const Insights: React.FC = () => {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['insights'],
    queryFn: () => api.getInsights(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-72 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-white rounded-xl border border-slate-200" />
          ))}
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
        <h3 className="text-base font-bold text-slate-900 mb-2">Failed to load consumer insights</h3>
        <p className="text-xs text-rose-600 font-mono mb-6">
          {error instanceof Error ? error.message : 'Backend connection error at /api/insights'}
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

  return (
    <div className="space-y-8 animate-fadeUp">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs uppercase tracking-wider text-indigo-600 font-semibold mb-1 flex items-center gap-2">
            <span>Voice of Customer Mining</span>
            {isFetching && (
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin inline" />
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <span>Actionable Insights</span>
            <span className="text-xs font-mono font-normal px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
              NLP Clustering & Extraction
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            onClick={() => exportToCsv('Consumer_Insights_Recommendations.csv', data)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => exportToJson('Consumer_Insights_Full.json', data)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-600" />
            <span>Export JSON</span>
          </button>
          <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shadow-sm">
            {data.length} Strategic Drivers
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Prioritized ROI</span>
          </div>
        </div>
      </div>

      {/* Description Banner */}
      <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3 shadow-xs">
        <MessageSquareQuote className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 leading-relaxed">
          High-frequency customer complaints and praised features extracted using n-gram collocation frequency and aspect-sentiment correlation. Prioritized recommendations include projected product, fulfillment, and marketing impact.
        </p>
      </div>

      {/* Interactive Word Cloud Visualizer */}
      <WordCloudVisualizer />

      {/* Cards Grid (md:grid-cols-2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {data.map((insight, idx) => (
          <InsightCard key={idx} insight={insight} index={idx} />
        ))}
      </div>
    </div>
  );
};
