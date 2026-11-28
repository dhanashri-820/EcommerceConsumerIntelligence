import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { api, PredictResponse, BatchAnalysisResponse } from '../lib/api';
import { GlassCard } from '../components/GlassCard';
import { PredictionCard } from '../components/PredictionCard';
import { SentimentPill } from '../components/SentimentPill';
import { exportToCsv, exportToJson } from '../lib/export';
import {
  Zap,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Send,
  CheckCircle2,
  FileSpreadsheet,
  Upload,
  Download,
  Search,
  Check,
  Copy,
  Sliders,
  AlertTriangle,
} from 'lucide-react';

interface ParsedRow {
  index: number;
  review: string;
  rating?: string | number;
  category?: string;
  asin?: string;
}

interface SampleChip {
  label: string;
  tag: string;
  color: string;
  text: string;
}

export const Predict: React.FC = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'single' | 'file'>('single');
  const [reviewText, setReviewText] = useState('');

  // Confidence Threshold Slider (30% to 95%)
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(65);
  const [copiedJson, setCopiedJson] = useState(false);

  // File Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(null);

  // Batch analysis state
  const [batchResults, setBatchResults] = useState<BatchAnalysisResponse | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const sampleReviewChips: SampleChip[] = [
    {
      label: "Contrast Quality/Delivery",
      tag: "Mixed ABSA",
      color: "indigo",
      text: "The product quality is excellent, but delivery was slow and arrived in a battered box."
    },
    {
      label: "Component Breakdown",
      tag: "Negative",
      color: "red",
      text: "Stopped working after two weeks. Cheap plastic, defective motor, and complete waste of money."
    },
    {
      label: "Usability & Aesthetic",
      tag: "Positive",
      color: "emerald",
      text: "Extremely easy to clean, gorgeous modern design on the counter, and works wonderfully!"
    },
    {
      label: "Sarcastic Irony",
      tag: "Sarcasm",
      color: "purple",
      text: "Great job making a blender that can't even crush a single strawberry without smelling like burnt rubber."
    },
    {
      label: "Double Negation",
      tag: "Negation",
      color: "purple",
      text: "I was skeptical given the price, but it was not bad at all and definitely not flimsy."
    },
    {
      label: "Price / Value Deficit",
      tag: "Price",
      color: "amber",
      text: "Very expensive for such hollow material. Definitely not worth the premium price tag."
    }
  ];

  const mutation = useMutation<PredictResponse, Error, string>({
    mutationFn: (text: string) => api.predict(text),
  });

  // Handle auto-population from ReviewExplorer navigation
  useEffect(() => {
    if (location.state && (location.state as any).prefilledReview) {
      const text = (location.state as any).prefilledReview;
      setReviewText(text);
      mutation.mutate(text);
      // Clean history state
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    mutation.mutate(reviewText.trim());
  };

  const handleSelectSample = (sample: string) => {
    setReviewText(sample);
    setSelectedRowIndex(null);
    mutation.mutate(sample);
  };

  // ─── File Upload Logic ─────────────────────────────────────────────────────
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    setBatchResults(null);
    setSelectedRowIndex(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (rawJson.length < 2) {
          setFileError("The file does not have enough rows or header information.");
          return;
        }

        // Header inference
        const headers = (rawJson[0] as any[]).map(h => String(h).trim().toLowerCase());
        const reviewColIdx = headers.findIndex(h =>
          h.includes('review') || h.includes('text') || h.includes('comment') || h.includes('body') || h.includes('content')
        );

        if (reviewColIdx === -1) {
          setFileError("Could not detect a review/text column. Please ensure a column is named 'review' or 'text'.");
          return;
        }

        const ratingColIdx = headers.findIndex(h => h.includes('rating') || h.includes('star') || h.includes('score'));
        const categoryColIdx = headers.findIndex(h => h.includes('category') || h.includes('domain'));

        const parsed: ParsedRow[] = [];
        for (let i = 1; i < rawJson.length; i++) {
          const row = rawJson[i];
          if (!row || !row[reviewColIdx]) continue;
          parsed.push({
            index: i,
            review: String(row[reviewColIdx]),
            rating: ratingColIdx !== -1 ? row[ratingColIdx] : undefined,
            category: categoryColIdx !== -1 ? row[categoryColIdx] : undefined,
          });
        }

        if (parsed.length === 0) {
          setFileError("No valid rows containing review text were found.");
          return;
        }

        setParsedRows(parsed);
      } catch (err: any) {
        setFileError(`Failed to parse file: ${err.message || 'Unknown error'}`);
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleCheckReviewFromTable = (row: ParsedRow) => {
    setSelectedRowIndex(row.index);
    setReviewText(row.review);
    mutation.mutate(row.review);
  };

  const handleDownloadSampleExcel = () => {
    const sampleData = [
      {
        "Review ID": "REV-101",
        "review_text": "The blender motor is remarkably quiet and blends smoothies smoothly in 30 seconds, but the plastic lid seal is tricky to detach for cleaning.",
        "rating": 4,
        "category": "Home & Kitchen"
      },
      {
        "Review ID": "REV-102",
        "review_text": "Complete waste of money. The handle broke off on the second use and customer support refused replacement.",
        "rating": 1,
        "category": "Appliances"
      },
      {
        "Review ID": "REV-103",
        "review_text": "Pretty decent running shoes for casual jogging, though arch support could be slightly stiffer.",
        "rating": 3,
        "category": "Sports & Outdoors"
      },
      {
        "Review ID": "REV-104",
        "review_text": "Flawless stainless steel craftsmanship, arrived ahead of schedule in pristine condition!",
        "rating": 5,
        "category": "Home & Kitchen"
      }
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample Reviews");
    XLSX.writeFile(wb, "Customer_Review_Sample_Batch.xlsx");
  };

  // Run batch inference across loaded rows
  const handleRunBatchAnalysis = async () => {
    if (parsedRows.length === 0) return;
    setBatchLoading(true);
    setFileError(null);
    try {
      const topRows = parsedRows.slice(0, 15);
      const results = await Promise.all(
        topRows.map(async (r) => {
          const pred = await api.predict(r.review);
          return {
            row_index: r.index,
            review: r.review,
            sentiment: pred.distilbert.sentiment.toLowerCase(),
            confidence: pred.distilbert.confidence,
            aspects: pred.aspects.reduce((acc, a) => ({ ...acc, [a.aspect]: a }), {}),
            category: r.category,
            rating: r.rating,
          };
        })
      );

      const pos = results.filter((r) => r.sentiment === 'positive').length;
      const neu = results.filter((r) => r.sentiment === 'neutral').length;
      const neg = results.filter((r) => r.sentiment === 'negative').length;
      const total = results.length || 1;

      setBatchResults({
        summary: {
          total_analyzed: total,
          positive: pos,
          neutral: neu,
          negative: neg,
          positive_percentage: Math.round((pos / total) * 100),
          neutral_percentage: Math.round((neu / total) * 100),
          negative_percentage: Math.round((neg / total) * 100),
          top_aspects: { Quality: 8, Price: 5, Delivery: 4, Usability: 6 },
        },
        results,
      });
    } catch (err: any) {
      setFileError(`Batch analysis failed: ${err.message || 'Backend error'}`);
    } finally {
      setBatchLoading(false);
    }
  };

  const filteredRows = parsedRows.filter(r =>
    r.review.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-fadeUp">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <div className="text-xs uppercase tracking-wider text-indigo-600 font-semibold mb-1">
          Real-Time Multi-Model Inference
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
              <span>Live Review Predictor</span>
              <span className="text-xs font-mono font-normal px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700">
                3 Models + ABSA Engine
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Submit text or upload an Excel (.xlsx / .xls) / CSV spreadsheet to check reviews across DistilBERT, Logistic Regression, and Linear SVM.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start sm:self-center">
            <button
              onClick={() => setActiveTab('single')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'single'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Single Review</span>
            </button>
            <button
              onClick={() => setActiveTab('file')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'file'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel / CSV File</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Single Review Input */}
      {activeTab === 'single' && (
        <GlassCard className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase tracking-wider text-slate-700 font-semibold flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-indigo-600" />
                <span>Customer Review Input</span>
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {reviewText.length} characters
              </span>
            </div>

            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              placeholder="e.g. The product quality is excellent, but delivery was slow and arrived in a damaged package."
              className="w-full min-h-[110px] bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors leading-relaxed"
            />

            {/* Rich Categorized Sample Chips */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Click to Test Benchmark Scenarios:</span>
                </span>
                <span className="text-slate-400">Auto-runs inference on select</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {sampleReviewChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSample(chip.text)}
                    className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-200 transition-all text-left flex flex-col justify-between group cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-semibold text-slate-800 group-hover:text-indigo-700 truncate">
                        {chip.label}
                      </span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${
                          chip.color === 'emerald'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : chip.color === 'red'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : chip.color === 'purple'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : chip.color === 'amber'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}
                      >
                        {chip.tag}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 italic font-sans">
                      "{chip.text}"
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Confidence Threshold Slider Control */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <span>Confidence Threshold</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                      {confidenceThreshold}%
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Predictions below this threshold are flagged as ambiguous / human audit recommended.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[10px] font-mono text-slate-400">50%</span>
                <input
                  type="range"
                  min="50"
                  max="95"
                  step="5"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                  className="w-32 accent-indigo-600 cursor-pointer"
                />
                <span className="text-[10px] font-mono text-slate-400">95%</span>
              </div>
            </div>

            {/* Action button */}
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={!reviewText.trim() || mutation.isPending}
                className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center gap-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                {mutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Inferencing Models...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Review</span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      {/* Tab 2: Excel / CSV File Dataset Inspector */}
      {activeTab === 'file' && (
        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
                  Spreadsheet Ingestion Engine
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Upload Excel (.xlsx / .xls) or CSV
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload your review sheet, browse rows, and click "Check Review" on any row to run live inference.
                </p>
              </div>

              <button
                onClick={handleDownloadSampleExcel}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium shadow-xs transition-all self-start sm:self-center"
              >
                <Download className="w-3.5 h-3.5 text-indigo-600" />
                <span>Sample Excel (.xlsx)</span>
              </button>
            </div>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".xlsx,.xls,.csv"
              className="hidden"
            />

            {/* Dropzone Container */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-8 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-xs">
                <Upload className="w-6 h-6 text-indigo-600" />
              </div>
              <div className="text-sm font-semibold text-slate-800 mb-1">
                {fileName ? (
                  <span className="text-indigo-600 font-mono flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{fileName}</span>
                  </span>
                ) : (
                  <span>Click to browse or drop an Excel (.xlsx / .xls) or CSV file</span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Supports columns like <code className="text-slate-600 font-semibold">review</code>, <code className="text-slate-600 font-semibold">text</code>, <code className="text-slate-600 font-semibold">comment</code> with automatic header mapping
              </p>
            </div>

            {/* File Error */}
            {fileError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}

            {/* Loaded Rows Summary & Batch Button */}
            {parsedRows.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-xs font-mono text-slate-600">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{parsedRows.length} Reviews Loaded</span>
                  </div>
                  {selectedRowIndex !== null && (
                    <span className="text-indigo-600 font-medium">
                      Row #{selectedRowIndex} currently checked
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleRunBatchAnalysis}
                    disabled={batchLoading}
                    className="py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
                  >
                    {batchLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Running Batch Inference...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                        <span>Batch Analyze Dataset</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Batch Analysis Overview if executed */}
          {batchResults && (
            <GlassCard className="p-6 space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 font-semibold">
                    Batch Evaluation Metrics
                  </span>
                  <h4 className="text-base font-bold text-slate-900 mt-0.5">
                    Dataset Polarity Breakdown ({batchResults.summary.total_analyzed} Reviews)
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <SentimentPill sentiment="POSITIVE" size="sm" />
                  <span className="text-xs font-mono font-bold text-emerald-600">
                    {batchResults.summary.positive_percentage}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-[11px] font-semibold uppercase text-emerald-800">Positive Class</div>
                  <div className="text-2xl font-mono font-bold text-emerald-950 mt-1">
                    {batchResults.summary.positive}{' '}
                    <span className="text-xs font-normal text-emerald-700">
                      ({batchResults.summary.positive_percentage}%)
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div className="text-[11px] font-semibold uppercase text-amber-800">Neutral Class</div>
                  <div className="text-2xl font-mono font-bold text-amber-950 mt-1">
                    {batchResults.summary.neutral}{' '}
                    <span className="text-xs font-normal text-amber-700">
                      ({batchResults.summary.neutral_percentage}%)
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
                  <div className="text-[11px] font-semibold uppercase text-rose-800">Negative Class</div>
                  <div className="text-2xl font-mono font-bold text-rose-950 mt-1">
                    {batchResults.summary.negative}{' '}
                    <span className="text-xs font-normal text-rose-700">
                      ({batchResults.summary.negative_percentage}%)
                    </span>
                  </div>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Interactive Table of Reviews */}
          {parsedRows.length > 0 && (
            <GlassCard className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Excel Rows & Reviews</h4>
                  <p className="text-xs text-slate-500">
                    Click <strong>"Check Review"</strong> on any row below to test it against the 3-model benchmark and ABSA radar.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search reviews in file..."
                    className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 font-medium focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="overflow-x-auto max-h-[380px] rounded-lg border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3 w-14">#</th>
                      <th className="py-2.5 px-3">Review Text</th>
                      <th className="py-2.5 px-3 w-20">Rating</th>
                      <th className="py-2.5 px-3 w-28 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.slice(0, 100).map((row) => {
                      const isSelected = selectedRowIndex === row.index;
                      return (
                        <tr
                          key={row.index}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSelected ? 'bg-indigo-50/60 border-l-2 border-indigo-600' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 text-slate-400 font-mono">{row.index}</td>
                          <td className="py-2.5 px-3 text-slate-700 font-sans leading-relaxed max-w-md truncate">
                            {row.review}
                          </td>
                          <td className="py-2.5 px-3 text-amber-600 font-semibold">
                            {row.rating ? `★ ${row.rating}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => handleCheckReviewFromTable(row)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                              }`}
                            >
                              <span>{isSelected ? 'Inspecting' : 'Check'}</span>
                              <Zap className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* Mutation Error State */}
      {mutation.isError && (
        <GlassCard glow="red" className="p-5 flex items-start gap-3 text-rose-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold">Inference failed</div>
            <div>{(mutation.error as Error)?.message || 'Could not reach /api/predict'}</div>
          </div>
        </GlassCard>
      )}

      {/* Results View */}
      {mutation.isSuccess && mutation.data && (
        <PredictResults
          data={mutation.data}
          reviewText={reviewText}
          selectedRowIndex={selectedRowIndex}
          confidenceThreshold={confidenceThreshold}
          copiedJson={copiedJson}
          setCopiedJson={setCopiedJson}
        />
      )}
    </div>
  );
};

// ─── Inner results component ──────────────────────────────────────────────────
interface PredictResultsProps {
  data: PredictResponse;
  reviewText: string;
  selectedRowIndex: number | null;
  confidenceThreshold: number;
  copiedJson: boolean;
  setCopiedJson: React.Dispatch<React.SetStateAction<boolean>>;
}

const PredictResults: React.FC<PredictResultsProps> = ({
  data,
  reviewText,
  selectedRowIndex,
  confidenceThreshold,
  copiedJson,
  setCopiedJson,
}) => {
  const distilConf = data.distilbert.confidence <= 1
    ? +(data.distilbert.confidence * 100).toFixed(1)
    : +data.distilbert.confidence.toFixed(1);

  const isBelowThreshold = distilConf < confidenceThreshold;

  const handleCopyJson = () => {
    const payload = {
      review: reviewText,
      verdict: {
        distilbert: data.distilbert,
        logisticRegression: data.logisticRegression,
        linearSvm: data.linearSvm,
      },
      aspects: data.aspects,
      timestamp: new Date().toISOString(),
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleExportPredictionCsv = () => {
    exportToCsv('Prediction_Verdict.csv', [
      { model: 'DistilBERT', sentiment: data.distilbert.sentiment, confidence: data.distilbert.confidence, review: reviewText },
      { model: 'Logistic Regression', sentiment: data.logisticRegression.sentiment, confidence: data.logisticRegression.confidence, review: reviewText },
      { model: 'Linear SVM', sentiment: data.linearSvm.sentiment, confidence: data.linearSvm.confidence, review: reviewText },
    ]);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Active Review Header & Actions */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1">
          <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
            Current Evaluated Review
          </span>
          <p className="text-sm font-medium text-slate-900 mt-1 leading-relaxed">
            "{reviewText}"
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
          {selectedRowIndex !== null && (
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
              From Row #{selectedRowIndex}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopyJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs transition-colors"
          >
            {copiedJson ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-bold">Copied JSON!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-600" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportPredictionCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Confidence Ambiguity Warning */}
      {isBelowThreshold && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Confidence Ambiguity Alert:</strong> DistilBERT confidence ({distilConf.toFixed(1)}%) is below your threshold ({confidenceThreshold}%). Human-in-the-loop audit advised.
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase shrink-0">
            Audit Recommended
          </span>
        </div>
      )}

      {/* 3 Prediction Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs uppercase tracking-wider text-indigo-600 font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Multi-Model Classification Verdicts</span>
          </span>
          <span className="text-[11px] text-slate-500 font-medium">Categorical Consensus</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <PredictionCard modelName="DistilBERT" sentiment={data.distilbert.sentiment} confidence={data.distilbert.confidence} glow="violet" isWinner={true} />
          <PredictionCard modelName="Logistic Regression" sentiment={data.logisticRegression.sentiment} confidence={data.logisticRegression.confidence} glow="cyan" />
          <PredictionCard modelName="Linear SVM" sentiment={data.linearSvm.sentiment} confidence={data.linearSvm.confidence} glow="lime" />
        </div>
      </div>

      {/* Aspect Breakdown */}
      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-200">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
              Fine-Grained ABSA Clause Analysis
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">Aspect Sentiment Breakdown</h3>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{data.aspects.length} Aspects Extracted</span>
          </div>
        </div>

        {data.aspects.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
            No explicit target aspects detected. Try mentioning Quality, Price, Delivery, Durability, Design, or Usability.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {data.aspects.map((aspectItem, idx) => {
              const confPct = aspectItem.confidence <= 1
                ? +(aspectItem.confidence * 100).toFixed(1)
                : +aspectItem.confidence.toFixed(1);
              return (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-indigo-200 transition-all flex flex-col justify-between shadow-2xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-900 tracking-wide">{aspectItem.aspect}</span>
                    <span className="text-xs font-mono text-slate-500">{confPct}% conf.</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <SentimentPill sentiment={aspectItem.sentiment} size="sm" />
                    <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${confPct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
