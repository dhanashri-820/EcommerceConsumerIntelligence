import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { CheckCircle2, Clock, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react';

export const ResearchEvaluation: React.FC = () => {
  const [showReports, setShowReports] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['research-summary'],
    queryFn: async () => (await apiClient.get('/api/research/summary')).data,
  });

  const reportsQuery = useQuery({
    queryKey: ['research-classification-reports'],
    queryFn: async () => (await apiClient.get('/api/research/classification-reports')).data,
    enabled: showReports,
  });

  if (summaryQuery.isLoading) {
    return <div className="h-80 rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 animate-pulse" />;
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 p-8 text-center">
        <AlertCircle className="w-7 h-7 text-rose-500 mx-auto mb-2" />
        <p className="text-xs text-[#68738a]">Failed to load research summary from /api/research/summary.</p>
      </div>
    );
  }

  const data = summaryQuery.data;
  const experiments: any[] = data.experiments || [];
  const crossDomain: any[] = data.cross_domain_metrics || [];
  const bootstrapCis: any[] = data.bootstrap_cis || [];
  const mcnemar: any[] = data.mcnemar_results || [];
  const absa = data.absa_evaluation;
  const figures: any[] = [...(data.research_figures || []), ...(data.arch_figures || [])];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#172033] dark:text-white">
          Research &amp; Experimental Evaluation
        </h1>
        <p className="text-xs text-[#68738a] dark:text-slate-400">
          Verified outputs from cross-domain evaluation, statistical significance testing, ABSA benchmarking, and generated figures.
        </p>
      </div>

      {/* Experiment Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {experiments.map((exp) => {
          const done = exp.status === 'completed';
          return (
            <div
              key={exp.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    done
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {done ? 'Completed' : 'Pending Execution'}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#172033] dark:text-white">{exp.name}</h3>
              <p className="text-[11px] font-mono text-[#68738a] dark:text-slate-400 mt-1">
                {exp.script} → {exp.output_path}
              </p>
            </div>
          );
        })}
      </div>

      {/* Statistical Validation */}
      {bootstrapCis.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-bold">Statistical Validation (95% Bootstrap CIs &amp; McNemar&apos;s Test)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e8ecf4] dark:border-slate-800 text-[10px] uppercase text-[#68738a]">
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3">Accuracy</th>
                  <th className="py-2 pr-3">Acc 95% CI</th>
                  <th className="py-2 pr-3">Macro F1</th>
                  <th className="py-2">Macro F1 95% CI</th>
                </tr>
              </thead>
              <tbody>
                {bootstrapCis.map((r) => (
                  <tr key={r.Model} className="border-b border-[#f1f3f9] dark:border-slate-800 last:border-0">
                    <td className="py-2 pr-3 font-bold">{r.Model}</td>
                    <td className="py-2 pr-3 font-mono">{Number(r.Accuracy).toFixed(4)}</td>
                    <td className="py-2 pr-3 font-mono">
                      [{Number(r['Accuracy 95% CI Low']).toFixed(4)}, {Number(r['Accuracy 95% CI High']).toFixed(4)}]
                    </td>
                    <td className="py-2 pr-3 font-mono">{Number(r['F1 (macro)']).toFixed(4)}</td>
                    <td className="py-2 font-mono">
                      [{Number(r['F1 (macro) 95% CI Low']).toFixed(4)}, {Number(r['F1 (macro) 95% CI High']).toFixed(4)}]
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {mcnemar.length > 0 && (
            <div className="overflow-x-auto pt-2 border-t border-[#e8ecf4] dark:border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e8ecf4] dark:border-slate-800 text-[10px] uppercase text-[#68738a]">
                    <th className="py-2 pr-3">Comparison</th>
                    <th className="py-2 pr-3">b / c</th>
                    <th className="py-2 pr-3">Chi-Squared</th>
                    <th className="py-2 pr-3">p-value</th>
                    <th className="py-2">Significant (p&lt;0.05)</th>
                  </tr>
                </thead>
                <tbody>
                  {mcnemar.map((m, idx) => (
                    <tr key={idx} className="border-b border-[#f1f3f9] dark:border-slate-800 last:border-0">
                      <td className="py-2 pr-3 font-semibold">{m['Model A']} vs {m['Model B']}</td>
                      <td className="py-2 pr-3 font-mono">{m['A correct & B wrong (b)']} / {m['A wrong & B correct (c)']}</td>
                      <td className="py-2 pr-3 font-mono">{Number(m['Chi-squared statistic']).toFixed(4)}</td>
                      <td className="py-2 pr-3 font-mono">{Number(m['p-value']).toFixed(6)}</td>
                      <td className="py-2 font-bold">
                        {String(m['Significant (p<0.05)']).toLowerCase() === 'true' ? 'Yes' : 'No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Cross-Domain Results Table */}
      {crossDomain.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold">Within-Domain &amp; Cross-Domain Generalization Matrix</h2>
            {data.classification_reports_available && (
              <button
                type="button"
                onClick={() => setShowReports((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#eef0ff] text-[#4d56c8] text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{showReports ? 'Hide Classification Reports' : 'View Classification Reports'}</span>
              </button>
            )}
          </div>

          {showReports && reportsQuery.data?.content && (
            <pre className="mb-4 p-4 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono max-h-72 overflow-auto">
              {reportsQuery.data.content}
            </pre>
          )}

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white dark:bg-slate-900">
                <tr className="border-b border-[#e8ecf4] dark:border-slate-800 text-[10px] uppercase text-[#68738a]">
                  <th className="py-2 pr-3">Scenario</th>
                  <th className="py-2 pr-3">Setting</th>
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3">Test N</th>
                  <th className="py-2 pr-3">Accuracy</th>
                  <th className="py-2">Macro F1</th>
                </tr>
              </thead>
              <tbody>
                {crossDomain.map((row, idx) => (
                  <tr key={idx} className="border-b border-[#f1f3f9] dark:border-slate-800 last:border-0">
                    <td className="py-2 pr-3 font-medium">{row.Scenario}</td>
                    <td className="py-2 pr-3 text-[#68738a]">{row.Setting}</td>
                    <td className="py-2 pr-3 font-semibold">{row.Model}</td>
                    <td className="py-2 pr-3 font-mono">{row.Test_N}</td>
                    <td className="py-2 pr-3 font-mono">{(Number(row.Accuracy) * 100).toFixed(2)}%</td>
                    <td className="py-2 font-mono">{Number(row['F1 (macro)']).toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABSA 50-Review Benchmark */}
      {absa && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <h2 className="text-sm font-bold mb-1">ABSA 50-Review Benchmark</h2>
          <p className="text-xs text-[#68738a] dark:text-slate-400 mb-3">
            Detection Micro F1: <strong>{absa.detection_micro?.f1}</strong> (P: {absa.detection_micro?.precision}, R: {absa.detection_micro?.recall}) • Matched Sentiment Accuracy: <strong>{absa.sentiment_on_detected_aspects?.accuracy}</strong> (n={absa.sentiment_on_detected_aspects?.evaluated_pairs})
          </p>
        </div>
      )}

      {/* Generated Figures Gallery */}
      {figures.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <ImageIcon className="w-4 h-4 text-[#5965df]" />
            <h2 className="text-sm font-bold">Generated Research Figures &amp; Architecture Diagrams</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {figures.map((fig) => (
              <div
                key={fig.url}
                className="rounded-xl border border-[#e8ecf4] dark:border-slate-800 p-3 bg-[#fafbfe] dark:bg-slate-950"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold truncate">{fig.name}</span>
                  <a
                    href={fig.url}
                    download={fig.filename}
                    className="text-[11px] font-semibold text-[#5965df] hover:underline"
                  >
                    Download PNG
                  </a>
                </div>
                <img
                  src={fig.url}
                  alt={fig.name}
                  className="w-full h-auto rounded-lg border border-[#e8ecf4] dark:border-slate-800"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
