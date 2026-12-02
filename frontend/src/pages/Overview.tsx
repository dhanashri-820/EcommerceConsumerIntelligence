import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, apiClient } from '../lib/api';
import { exportToCsv } from '../lib/export';
import { useToast } from '../store/toast';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  RefreshCw,
  AlertCircle,
  MessageSquareText,
  ThumbsUp,
  ThumbsDown,
  MinusCircle,
  TrendingUp,
  Zap,
  Download,
  FileText,
} from 'lucide-react';

const COLORS = {
  positive: '#0f7f86',
  neutral: '#e39a2d',
  negative: '#c4513d',
  accent: '#0f7f86',
};

export const Overview: React.FC = () => {
  const { showToast } = useToast();
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const overviewQuery = useQuery({
    queryKey: ['overview'],
    queryFn: () => api.getOverview(),
  });

  const trendsQuery = useQuery({
    queryKey: ['analytics-trends', categoryFilter],
    queryFn: async () => {
      const params = categoryFilter !== 'All' ? { domain: categoryFilter } : {};
      const res = await apiClient.get('/api/analytics/trends', { params });
      return res.data;
    },
  });

  const aspectsQuery = useQuery({
    queryKey: ['aspects-summary'],
    queryFn: () => api.getAspectsSummary(),
  });

  const metricsQuery = useQuery({
    queryKey: ['models-metrics'],
    queryFn: () => api.getMetrics(),
  });

  const compareQuery = useQuery({
    queryKey: ['products-compare'],
    queryFn: async () => {
      const res = await apiClient.get('/api/products/compare');
      return res.data;
    },
  });

  const recentPredictions = useMemo(() => {
    try {
      const saved = localStorage.getItem('eci_live_predict_history_v1');
      return saved ? JSON.parse(saved).slice(0, 6) : [];
    } catch {
      return [];
    }
  }, []);

  const handleRefreshAll = () => {
    overviewQuery.refetch();
    trendsQuery.refetch();
    aspectsQuery.refetch();
    metricsQuery.refetch();
    compareQuery.refetch();
  };

  const isLoading = overviewQuery.isLoading || aspectsQuery.isLoading || metricsQuery.isLoading;
  const isError = overviewQuery.isError;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800" />
          <div className="h-80 rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (isError || !overviewQuery.data) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 p-8 text-center max-w-lg mx-auto my-12">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-[#172033] dark:text-white mb-1">
          Unable to load overview analytics
        </h3>
        <p className="text-xs text-[#68738a] dark:text-slate-400 mb-5">
          Verify the FastAPI backend is running on port 8000 and datasets are present in data/processed/.
        </p>
        <button
          onClick={handleRefreshAll}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5965df] text-white text-xs font-semibold hover:bg-[#4d56c8]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const ov = overviewQuery.data;

  // Compute filtered counts if a specific category is selected from compareQuery
  const compareRows: any[] = compareQuery.data?.categories || compareQuery.data?.comparison || [];
  const selectedCatRow =
    categoryFilter !== 'All'
      ? compareRows.find((c: any) => (c.category || c.domain) === categoryFilter)
      : null;

  const totalReviews = selectedCatRow?.total_reviews ?? ov.totalReviews;
  const posCount = selectedCatRow?.positive ?? ov.distribution.positive;
  const negCount = selectedCatRow?.negative ?? ov.distribution.negative;
  const neuCount = selectedCatRow?.neutral ?? ov.distribution.neutral;
  const posPct = totalReviews > 0 ? ((posCount / totalReviews) * 100).toFixed(1) : '0.0';

  const donutData = [
    { name: 'Positive', value: posCount, color: COLORS.positive },
    { name: 'Neutral', value: neuCount, color: COLORS.neutral },
    { name: 'Negative', value: negCount, color: COLORS.negative },
  ];

  const trendData: any[] =
    trendsQuery.data?.quarterly_trends ||
    trendsQuery.data?.trends ||
    trendsQuery.data?.monthly_trends ||
    [];
  const aspectData = (aspectsQuery.data || []).map((a) => ({
    aspect: a.aspect,
    Positive: a.positive,
    Neutral: a.neutral,
    Negative: a.negative,
  }));
  const modelData = (metricsQuery.data?.metrics || []).map((m) => ({
    model: m.model,
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    'Macro F1': Number((m.macroF1 * 100).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#172033] dark:text-white tracking-tight">
            Executive Consumer Intelligence
          </h1>
          <p className="text-xs text-[#68738a] dark:text-slate-400 mt-0.5">
            Live metrics computed from the 45,000-review multi-domain dataset and trained NLP models.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter overview by category"
            className="text-xs font-semibold px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-700 text-[#172033] dark:text-slate-100 outline-none focus:border-[#5965df]"
          >
            <option value="All">All Categories (45K)</option>
            <option value="Home & Kitchen">Home &amp; Kitchen</option>
            <option value="Appliances">Appliances</option>
            <option value="Sports & Outdoors">Sports &amp; Outdoors</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const rows = [
                { metric: 'Category Filter', value: categoryFilter },
                { metric: 'Total Reviews', value: totalReviews },
                { metric: 'Positive Reviews', value: posCount },
                { metric: 'Neutral Reviews', value: neuCount },
                { metric: 'Negative Reviews', value: negCount },
                { metric: 'Positive %', value: `${posPct}%` },
              ];
              exportToCsv(`Dashboard_Overview_${categoryFilter.replace(/[^a-zA-Z0-9]/g, '_')}.csv`, rows);
              showToast('Exported dashboard KPIs to CSV.', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-xs font-bold"
            style={{ background: 'var(--soft)', color: 'var(--a)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const md = [
                '# Ecommerce Sentiment Intelligence — Dashboard Summary',
                `Generated: ${new Date().toISOString()}`,
                `Category Scope: ${categoryFilter}`,
                '',
                `- **Total Reviews:** ${totalReviews.toLocaleString()}`,
                `- **Positive:** ${posCount.toLocaleString()} (${posPct}%)`,
                `- **Neutral:** ${neuCount.toLocaleString()}`,
                `- **Negative:** ${negCount.toLocaleString()}`,
              ].join('\n');
              const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `Dashboard_Summary_${new Date().toISOString().slice(0, 10)}.md`;
              a.click();
              URL.revokeObjectURL(url);
              showToast('Exported dashboard summary report (.md).', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-xs font-bold"
            style={{ background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink)' }}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export Summary</span>
          </button>

          <button
            type="button"
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-xs font-semibold transition-colors"
            style={{ background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${overviewQuery.isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Reviews', value: totalReviews.toLocaleString(), icon: MessageSquareText, color: 'text-[#5965df]', bg: 'bg-[#eef0ff] dark:bg-indigo-950/60' },
          { label: 'Positive Reviews', value: posCount.toLocaleString(), icon: ThumbsUp, color: 'text-[#10a879]', bg: 'bg-emerald-50 dark:bg-emerald-950/60' },
          { label: 'Negative Reviews', value: negCount.toLocaleString(), icon: ThumbsDown, color: 'text-[#e45b70]', bg: 'bg-rose-50 dark:bg-rose-950/60' },
          { label: 'Neutral Reviews', value: neuCount.toLocaleString(), icon: MinusCircle, color: 'text-[#f3a712]', bg: 'bg-amber-50 dark:bg-amber-950/60' },
          { label: 'Positive Sentiment %', value: `${posPct}%`, icon: TrendingUp, color: 'text-[#5965df]', bg: 'bg-[#eef0ff] dark:bg-indigo-950/60' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-[#68738a] dark:text-slate-400">
                  {kpi.label}
                </span>
                <span className={`p-1.5 rounded-lg ${kpi.bg} ${kpi.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-2xl font-extrabold text-[#172033] dark:text-white tracking-tight">
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 1: Sentiment Distribution Donut + Sentiment Trend Line */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#172033] dark:text-white mb-1">
            Sentiment Distribution
          </h3>
          <p className="text-[11px] text-[#68738a] dark:text-slate-400 mb-4">
            Class balance for {categoryFilter === 'All' ? 'all 3 domains' : categoryFilter}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => v.toLocaleString()} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#172033] dark:text-white mb-1">
            Sentiment Trend Over Time
          </h3>
          <p className="text-[11px] text-[#68738a] dark:text-slate-400 mb-4">
            Aggregated review polarity timeline from dataset timestamps
          </p>
          {trendData.length === 0 ? (
            <div className="h-64 grid place-items-center text-xs text-[#68738a]">
              No timeline points returned for this filter.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                  <XAxis dataKey={trendData[0]?.period ? 'period' : 'month'} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="positive" stroke={COLORS.positive} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="neutral" stroke={COLORS.neutral} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="negative" stroke={COLORS.negative} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Aspect-Wise Horizontal Bar + Model Performance Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#172033] dark:text-white mb-1">
            Aspect-Wise Sentiment Breakdown
          </h3>
          <p className="text-[11px] text-[#68738a] dark:text-slate-400 mb-4">
            Extracted aspect mentions across Quality, Price, Delivery, Durability, Design &amp; Usability
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aspectData} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="aspect" type="category" tick={{ fontSize: 11 }} width={76} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Positive" stackId="a" fill={COLORS.positive} />
                <Bar dataKey="Neutral" stackId="a" fill={COLORS.neutral} />
                <Bar dataKey="Negative" stackId="a" fill={COLORS.negative} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#172033] dark:text-white mb-1">
            Model Performance Comparison (%)
          </h3>
          <p className="text-[11px] text-[#68738a] dark:text-slate-400 mb-4">
            Held-out benchmark accuracy and Macro F1 across trained models
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                <XAxis dataKey="model" tick={{ fontSize: 11 }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Accuracy" fill="#0f7f86" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Macro F1" fill="#4a5fc1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category-Wise Comparison Bar */}
      {compareRows.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#172033] dark:text-white mb-1">
            Category-Wise Sentiment Volume
          </h3>
          <p className="text-[11px] text-[#68738a] dark:text-slate-400 mb-4">
            Comparison across Home &amp; Kitchen, Appliances, and Sports &amp; Outdoors
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                <XAxis dataKey={compareRows[0]?.category ? 'category' : 'domain'} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="positive" name="Positive" fill={COLORS.positive} radius={[4, 4, 0, 0]} />
                <Bar dataKey="neutral" name="Neutral" fill={COLORS.neutral} radius={[4, 4, 0, 0]} />
                <Bar dataKey="negative" name="Negative" fill={COLORS.negative} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Live Predictions Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#172033] dark:text-white">
              Recent Live Predictions
            </h3>
            <p className="text-[11px] text-[#68738a] dark:text-slate-400">
              Saved from your Live Prediction sessions
            </p>
          </div>
          <Link
            to="/live-predict"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5965df] hover:underline"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Open Live Predictor</span>
          </Link>
        </div>

        {recentPredictions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#68738a] dark:text-slate-400 border border-dashed border-[#e8ecf4] dark:border-slate-700 rounded-xl">
            No live predictions logged yet. Run a prediction in Live Prediction to see history here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#e8ecf4] dark:border-slate-800 text-[10px] uppercase tracking-wider text-[#68738a]">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Review</th>
                  <th className="py-2 pr-3">Sentiment</th>
                  <th className="py-2 pr-3">Agreement</th>
                  <th className="py-2 text-right">Latency</th>
                </tr>
              </thead>
              <tbody>
                {recentPredictions.map((p: any) => (
                  <tr key={p.id} className="border-b border-[#f1f3f9] dark:border-slate-800 last:border-0">
                    <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{p.category}</td>
                    <td className="py-2.5 pr-3 max-w-xs truncate">{p.text}</td>
                    <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">{p.primarySentiment}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{p.agreement ? 'Agree' : 'Disagree'}</td>
                    <td className="py-2.5 text-right font-mono whitespace-nowrap">{p.latency_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
