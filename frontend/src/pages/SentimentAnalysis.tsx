import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, apiClient } from '../lib/api';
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
import { AlertCircle, RefreshCw } from 'lucide-react';

const COLORS = { positive: '#10a879', neutral: '#f3a712', negative: '#e45b70' };

export const SentimentAnalysis: React.FC = () => {
  const [domain, setDomain] = useState('All');

  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: () => api.getOverview() });
  const trendsQuery = useQuery({
    queryKey: ['sentiment-trends', domain],
    queryFn: async () => {
      const params = domain !== 'All' ? { domain } : {};
      return (await apiClient.get('/api/analytics/trends', { params })).data;
    },
  });
  const wordCloudQuery = useQuery({
    queryKey: ['wordcloud'],
    queryFn: () => api.getWordCloud(),
  });
  const compareQuery = useQuery({
    queryKey: ['products-compare'],
    queryFn: async () => (await apiClient.get('/api/products/compare')).data,
  });

  if (overviewQuery.isLoading) {
    return <div className="h-72 rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 animate-pulse" />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 p-8 text-center">
        <AlertCircle className="w-7 h-7 text-rose-500 mx-auto mb-2" />
        <p className="text-xs text-[#68738a]">Failed to load sentiment analytics from backend.</p>
      </div>
    );
  }

  const ov = overviewQuery.data;
  const distData = [
    { name: 'Positive', value: ov.distribution.positive, color: COLORS.positive },
    { name: 'Neutral', value: ov.distribution.neutral, color: COLORS.neutral },
    { name: 'Negative', value: ov.distribution.negative, color: COLORS.negative },
  ];
  const trends: any[] =
    trendsQuery.data?.quarterly_trends ||
    trendsQuery.data?.trends ||
    trendsQuery.data?.monthly_trends ||
    [];
  const compareRows: any[] = compareQuery.data?.categories || compareQuery.data?.comparison || [];
  const words = wordCloudQuery.data?.words || [];
  const posWords = words.filter((w) => w.sentiment === 'POSITIVE').slice(0, 12);
  const negWords = words.filter((w) => w.sentiment === 'NEGATIVE').slice(0, 12);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#172033] dark:text-white">
            Sentiment Analysis &amp; Keyword Drivers
          </h1>
          <p className="text-xs text-[#68738a] dark:text-slate-400">
            Overall polarity distribution, category breakdown, timeline trends, and top positive/negative terms.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="text-xs font-semibold px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-700"
          >
            <option value="All">All Categories</option>
            <option value="Home & Kitchen">Home &amp; Kitchen</option>
            <option value="Appliances">Appliances</option>
            <option value="Sports & Outdoors">Sports &amp; Outdoors</option>
          </select>
          <button
            onClick={() => {
              overviewQuery.refetch();
              trendsQuery.refetch();
              wordCloudQuery.refetch();
            }}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-700"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold mb-3">Overall Polarity Split</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88}>
                  {distData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold mb-3">Sentiment Trend ({domain})</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                <XAxis dataKey={trends[0]?.period ? 'period' : 'month'} tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="positive" stroke={COLORS.positive} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="neutral" stroke={COLORS.neutral} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="negative" stroke={COLORS.negative} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {compareRows.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold mb-3">Sentiment by Product Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ecf4" />
                <XAxis dataKey={compareRows[0]?.category ? 'category' : 'domain'} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="positive" name="Positive" fill={COLORS.positive} />
                <Bar dataKey="neutral" name="Neutral" fill={COLORS.neutral} />
                <Bar dataKey="negative" name="Negative" fill={COLORS.negative} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Keyword Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#10a879] mb-3">Top Positive Keywords</h3>
          <div className="flex flex-wrap gap-2">
            {posWords.map((w) => (
              <span
                key={w.text}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
              >
                {w.text} ({w.value})
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#e45b70] mb-3">Top Negative Keywords</h3>
          <div className="flex flex-wrap gap-2">
            {negWords.map((w) => (
              <span
                key={w.text}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
              >
                {w.text} ({w.value})
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
