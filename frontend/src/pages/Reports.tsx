import React, { useState } from 'react';
import { api, apiClient } from '../lib/api';
import { exportToCsv, exportToJson } from '../lib/export';
import { useToast } from '../store/toast';
import { Download, FileText, FileSpreadsheet, Info } from 'lucide-react';

export const Reports: React.FC = () => {
  const { showToast } = useToast();
  const [domainFilter, setDomainFilter] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const handleDownloadHistoryCsv = () => {
    try {
      const raw = localStorage.getItem('eci_live_predict_history_v1');
      const items = raw ? JSON.parse(raw) : [];
      if (!items.length) {
        showToast('No live prediction history saved yet.', 'info');
        return;
      }
      exportToCsv(`Prediction_History_${new Date().toISOString().slice(0, 10)}.csv`, items);
      showToast(`Exported ${items.length} prediction records to CSV.`, 'success');
    } catch {
      showToast('Failed to export prediction history.', 'error');
    }
  };

  const handleDownloadFilteredReviews = async () => {
    setBusy('reviews');
    try {
      const res = await api.getReviews({
        domain: domainFilter || undefined,
        sentiment: sentimentFilter || undefined,
        page: 1,
        page_size: 200,
      });
      if (!res.items.length) {
        showToast('No matching reviews found for the selected filter.', 'info');
        return;
      }
      const rows = res.items.map((r) => ({
        id: r.id,
        domain: r.domain,
        rating: r.rating,
        sentiment: r.sentiment,
        text: r.text,
        aspects: JSON.stringify(r.aspects),
      }));
      exportToCsv('Filtered_Reviews_Export.csv', rows);
      showToast(`Exported ${rows.length} filtered reviews to CSV.`, 'success');
    } catch {
      showToast('Failed to fetch reviews from backend.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadResearchCsv = async () => {
    setBusy('research');
    try {
      const summary = (await apiClient.get('/api/research/summary')).data;
      if (!summary.cross_domain_metrics?.length) {
        showToast('No cross-domain evaluation metrics available yet.', 'info');
        return;
      }
      exportToCsv('Research_CrossDomain_Metrics.csv', summary.cross_domain_metrics);
      showToast('Exported evaluation metrics CSV.', 'success');
    } catch {
      showToast('Failed to export research metrics.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadModelMetricsJson = async () => {
    setBusy('models');
    try {
      const metrics = await api.getMetrics();
      exportToJson('Model_Comparison_Metrics.json', metrics);
      showToast('Exported model comparison metrics JSON.', 'success');
    } catch {
      showToast('Failed to export model metrics.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleGenerateSummaryReport = async () => {
    setBusy('summary');
    try {
      const [ov, summary] = await Promise.all([
        api.getOverview(),
        apiClient.get('/api/research/summary').then((r) => r.data),
      ]);
      const lines = [
        '# Ecommerce Consumer Intelligence — Executive Summary Report',
        `Generated: ${new Date().toISOString()}`,
        '',
        '## Dataset Overview',
        `- Total Reviews Analyzed: ${ov.totalReviews.toLocaleString()}`,
        `- Positive: ${ov.distribution.positive.toLocaleString()} (${ov.positivePct}%)`,
        `- Neutral: ${ov.distribution.neutral.toLocaleString()} (${ov.neutralPct}%)`,
        `- Negative: ${ov.distribution.negative.toLocaleString()} (${ov.negativePct}%)`,
        '',
        '## Statistical Evaluation (Bootstrap 95% CIs)',
        ...(summary.bootstrap_cis || []).map(
          (r: any) =>
            `- **${r.Model}**: Accuracy ${Number(r.Accuracy).toFixed(4)} [${Number(r['Accuracy 95% CI Low']).toFixed(4)}, ${Number(r['Accuracy 95% CI High']).toFixed(4)}], Macro F1 ${Number(r['F1 (macro)']).toFixed(4)}`
        ),
        '',
        '## ABSA 50-Review Benchmark',
        summary.absa_evaluation
          ? `- Aspect Detection Micro F1: ${summary.absa_evaluation.detection_micro?.f1}, Matched Sentiment Accuracy: ${summary.absa_evaluation.sentiment_on_detected_aspects?.accuracy}`
          : '- Pending execution',
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ECI_Summary_Report_${new Date().toISOString().slice(0, 10)}.md`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Generated and downloaded Markdown summary report.', 'success');
    } catch {
      showToast('Failed to generate summary report.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-extrabold text-[#172033] dark:text-white">
          Reports &amp; Data Exports
        </h1>
        <p className="text-xs text-[#68738a] dark:text-slate-400">
          Export prediction logs, filtered dataset records, evaluation tables, and generated summary reports.
        </p>
      </div>

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#eef0ff] dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs text-[#4d56c8] dark:text-indigo-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Exports are generated from live backend data and saved experiment outputs in CSV, JSON, and Markdown formats. (PDF generation is intentionally omitted.)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileSpreadsheet className="w-4 h-4 text-[#5965df]" />
            <span>Prediction History CSV</span>
          </div>
          <p className="text-xs text-[#68738a] dark:text-slate-400">
            Download all reviews analyzed in your Live Prediction session with confidence scores and aspect tags.
          </p>
          <button
            onClick={handleDownloadHistoryCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5965df] text-white text-xs font-semibold hover:bg-[#4d56c8]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Prediction History</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileText className="w-4 h-4 text-[#10a879]" />
            <span>Executive Summary Report (.md)</span>
          </div>
          <p className="text-xs text-[#68738a] dark:text-slate-400">
            Generate a Markdown summary compiled from live dataset stats, bootstrap CIs, and ABSA benchmarks.
          </p>
          <button
            onClick={handleGenerateSummaryReport}
            disabled={busy === 'summary'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10a879] text-white text-xs font-semibold disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{busy === 'summary' ? 'Generating...' : 'Generate Summary Report'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3 md:col-span-2">
          <div className="text-sm font-bold">Filtered Review Dataset Export (up to 200 rows per export)</div>
          <div className="flex flex-wrap gap-3">
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700"
            >
              <option value="">All Domains</option>
              <option value="Home & Kitchen">Home &amp; Kitchen</option>
              <option value="Appliances">Appliances</option>
              <option value="Sports & Outdoors">Sports &amp; Outdoors</option>
            </select>
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700"
            >
              <option value="">All Sentiments</option>
              <option value="POSITIVE">Positive</option>
              <option value="NEUTRAL">Neutral</option>
              <option value="NEGATIVE">Negative</option>
            </select>
            <button
              onClick={handleDownloadFilteredReviews}
              disabled={busy === 'reviews'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5965df] text-white text-xs font-semibold disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{busy === 'reviews' ? 'Exporting...' : 'Download Filtered Reviews CSV'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="text-sm font-bold">Cross-Domain Research Metrics (CSV)</div>
          <button
            onClick={handleDownloadResearchCsv}
            disabled={busy === 'research'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#eef0ff] text-[#4d56c8] text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Evaluation CSV</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="text-sm font-bold">Model Comparison Metrics (JSON)</div>
          <button
            onClick={handleDownloadModelMetricsJson}
            disabled={busy === 'models'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#eef0ff] text-[#4d56c8] text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Model JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
};
