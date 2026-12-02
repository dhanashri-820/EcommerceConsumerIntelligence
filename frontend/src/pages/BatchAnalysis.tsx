import React, { useState, useMemo } from 'react';
import { apiClient, UploadedCsvResponse, BatchAnalysisResponse } from '../lib/api';
import { exportToCsv } from '../lib/export';
import { useToast } from '../store/toast';
import { UploadCloud, Download, Play, AlertCircle, FileSpreadsheet, FileText } from 'lucide-react';

export const BatchAnalysis: React.FC = () => {
  const { showToast } = useToast();
  const [uploadData, setUploadData] = useState<UploadedCsvResponse | null>(null);
  const [analysis, setAnalysis] = useState<BatchAnalysisResponse | null>(null);
  const [sampleLimit, setSampleLimit] = useState<number>(50);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentimentFilter, setSentimentFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'row' | 'conf_desc' | 'conf_asc'>('row');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Only .csv files are accepted.');
      return;
    }

    setError(null);
    setAnalysis(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post<UploadedCsvResponse>('/api/upload-csv', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadData(res.data);
      showToast(`Uploaded ${res.data.filename} (${res.data.valid_rows_count} valid rows).`, 'success');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to upload CSV file.');
      setUploadData(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRunBatch = async () => {
    if (!uploadData) return;
    setError(null);
    setAnalyzing(true);
    try {
      const res = await apiClient.post<BatchAnalysisResponse>('/api/analyze-uploaded-csv', {
        file_id: uploadData.file_id,
        sample_limit: sampleLimit,
      });
      setAnalysis(res.data);
      showToast(`Analyzed ${res.data.summary.total_analyzed} reviews.`, 'success');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Batch analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredResults = useMemo(() => {
    if (!analysis?.results) return [];
    let rows = [...analysis.results];
    if (sentimentFilter !== 'ALL') {
      rows = rows.filter((r) => r.sentiment.toUpperCase() === sentimentFilter);
    }
    if (sortOrder === 'conf_desc') rows.sort((a, b) => b.confidence - a.confidence);
    if (sortOrder === 'conf_asc') rows.sort((a, b) => a.confidence - b.confidence);
    return rows;
  }, [analysis, sentimentFilter, sortOrder]);

  const handleDownloadCsv = () => {
    if (!filteredResults.length) return;
    const rows = filteredResults.map((r) => ({
      row_index: r.row_index,
      review: r.review,
      sentiment: r.sentiment,
      confidence: r.confidence,
      aspects: Object.entries(r.aspects || {})
        .map(([k, v]: [string, any]) => `${k}:${v.sentiment}`)
        .join('; '),
    }));
    exportToCsv('Batch_Sentiment_Results.csv', rows);
    showToast('Downloaded batch results CSV.', 'success');
  };

  const handleExportSummaryReport = () => {
    if (!analysis || !uploadData) return;
    const s = analysis.summary;
    const avgConf =
      analysis.results.length > 0
        ? (
            (analysis.results.reduce((acc, r) => acc + r.confidence, 0) /
              analysis.results.length) *
            100
          ).toFixed(1)
        : '0.0';

    const topAspectsLines = Object.entries(s.top_aspects || {})
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .map(([asp, cnt]) => `- **${asp}**: ${cnt} mentions`);

    const sampleNeg = analysis.results
      .filter((r) => r.sentiment.toLowerCase() === 'negative')
      .slice(0, 3)
      .map((r) => `- (${Math.round(r.confidence * 100)}%) ${r.review}`);

    const samplePos = analysis.results
      .filter((r) => r.sentiment.toLowerCase() === 'positive')
      .slice(0, 3)
      .map((r) => `- (${Math.round(r.confidence * 100)}%) ${r.review}`);

    const report = [
      '# Batch Sentiment Analysis Summary Report',
      `Generated: ${new Date().toISOString()}`,
      `Source File: ${uploadData.filename} (${uploadData.valid_rows_count} valid rows, ${uploadData.duplicates_count} duplicates)`,
      '',
      '## Sentiment Distribution',
      `- **Total Analyzed:** ${s.total_analyzed}`,
      `- **Positive:** ${s.positive} (${s.positive_percentage}%)`,
      `- **Neutral:** ${s.neutral} (${s.neutral_percentage}%)`,
      `- **Negative:** ${s.negative} (${s.negative_percentage}%)`,
      `- **Average Model Confidence:** ${avgConf}%`,
      '',
      '## Top Mentioned Aspects',
      ...(topAspectsLines.length ? topAspectsLines : ['- No aspects detected']),
      '',
      '## Sample Positive Reviews',
      ...(samplePos.length ? samplePos : ['- None in this batch']),
      '',
      '## Sample Negative Reviews',
      ...(sampleNeg.length ? sampleNeg : ['- None in this batch']),
    ].join('\n');

    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Batch_Summary_Report_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported batch summary report (.md).', 'success');
  };

  const pillStyle = (s: string) => {
    const l = s.toLowerCase();
    if (l === 'positive') return { bg: 'var(--soft)', color: 'var(--a)' };
    if (l === 'negative') return { bg: 'rgba(196,81,61,0.15)', color: 'var(--a3)' };
    return { bg: 'rgba(227,154,45,0.18)', color: 'var(--a2)' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight" style={{ color: 'var(--ink)' }}>
          Batch CSV analysis
        </h1>
        <p className="text-[14px] mt-1" style={{ color: 'var(--muted)' }}>
          Upload a review CSV (max 5 MB / 1,000 rows), run DistilBERT + ABSA predictions, and export results.
        </p>
      </div>

      {/* Upload card */}
      <div
        className="rounded-[12px] p-5 space-y-4"
        style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-[8px] text-sm font-bold text-white cursor-pointer" style={{ background: 'var(--a)' }}>
            <UploadCloud className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Choose CSV file'}</span>
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>

          {uploadData && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                <span>Rows to analyze:</span>
                <select
                  value={sampleLimit}
                  onChange={(e) => setSampleLimit(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-[8px] text-xs font-semibold"
                  style={{ background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--ink)' }}
                >
                  <option value={20}>20 rows</option>
                  <option value={50}>50 rows</option>
                  <option value={100}>100 rows (max)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleRunBatch}
                disabled={analyzing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] text-xs font-bold text-white disabled:opacity-50"
                style={{ background: 'var(--a)' }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{analyzing ? 'Running predictions...' : 'Run batch prediction'}</span>
              </button>
            </div>
          )}
        </div>

        {uploadData && (
          <div className="text-xs p-3 rounded-[8px]" style={{ background: 'var(--bg)', border: '1px solid var(--line)' }}>
            <strong>{uploadData.filename}</strong> — {uploadData.valid_rows_count} valid rows • Detected text column:{' '}
            <code>{uploadData.detected_columns.review_column}</code> • Duplicates: {uploadData.duplicates_count}
          </div>
        )}

        {analyzing && (
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg)' }}>
            <div className="h-full w-2/3 animate-pulse rounded-full" style={{ background: 'var(--a)' }} />
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-xs font-semibold p-3 rounded-[8px]" style={{ background: 'rgba(196,81,61,0.12)', color: 'var(--a3)' }}>
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Empty state */}
      {!uploadData && !error && (
        <div className="rounded-[12px] p-10 text-center" style={{ border: '2px dashed var(--line)', color: 'var(--muted)' }}>
          <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 opacity-60" />
          <p className="text-sm font-semibold">Upload a CSV with a <code>review</code> or <code>text</code> column to begin batch analysis.</p>
        </div>
      )}

      {/* Results */}
      {analysis && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Analyzed', val: analysis.summary.total_analyzed, color: 'var(--ink)' },
              { label: 'Positive', val: `${analysis.summary.positive} (${analysis.summary.positive_percentage}%)`, color: 'var(--a)' },
              { label: 'Neutral', val: `${analysis.summary.neutral} (${analysis.summary.neutral_percentage}%)`, color: 'var(--a2)' },
              { label: 'Negative', val: `${analysis.summary.negative} (${analysis.summary.negative_percentage}%)`, color: 'var(--a3)' },
            ].map((k) => (
              <div key={k.label} className="rounded-[12px] p-4" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
                <div className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{k.label}</div>
                <div className="text-xl font-extrabold mt-1" style={{ color: k.color }}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="rounded-[12px] p-5 space-y-4" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <select
                  value={sentimentFilter}
                  onChange={(e) => setSentimentFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-[8px] text-xs font-semibold"
                  style={{ background: 'var(--bg)', border: '1px solid var(--line)' }}
                >
                  <option value="ALL">All sentiments</option>
                  <option value="POSITIVE">Positive</option>
                  <option value="NEUTRAL">Neutral</option>
                  <option value="NEGATIVE">Negative</option>
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'row' | 'conf_desc' | 'conf_asc')}
                  className="px-3 py-1.5 rounded-[8px] text-xs font-semibold"
                  style={{ background: 'var(--bg)', border: '1px solid var(--line)' }}
                >
                  <option value="row">Sort: Row order</option>
                  <option value="conf_desc">Sort: Highest confidence</option>
                  <option value="conf_asc">Sort: Lowest confidence</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSummaryReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-xs font-bold"
                  style={{ background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--ink)' }}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Export summary report</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] text-xs font-bold"
                  style={{ background: 'var(--soft)', color: 'var(--a)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download results as CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--muted)' }}>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Review</th>
                    <th className="py-2 pr-3">Sentiment</th>
                    <th className="py-2 text-right">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map((r) => {
                    const st = pillStyle(r.sentiment);
                    return (
                      <tr key={r.row_index} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td className="py-2.5 pr-3 font-mono">{r.row_index}</td>
                        <td className="py-2.5 pr-3 max-w-md truncate">{r.review}</td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize" style={{ background: st.bg, color: st.color }}>
                            {r.sentiment}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold">{Math.round(r.confidence * 100)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
