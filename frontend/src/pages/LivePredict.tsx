import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { apiClient } from '../lib/api';
import { useToast } from '../store/toast';

/* ───── Types ───── */
interface EnhancedModelResult {
  model: string;
  label: string;
  confidence: number;
  confidence_type?: string;
  probabilities: Record<string, number>;
}

interface EnhancedAspectResult {
  aspect: string;
  sentiment: string;
  confidence: number;
  matched_keyword: string;
  supporting_text: string;
}

interface EnhancedPredictResponse {
  text: string;
  category: string;
  models: EnhancedModelResult[];
  aspects: EnhancedAspectResult[];
  agreement: boolean;
  latency_ms: number;
  timestamp: string;
  warnings: string[];
}

interface HistoryEntry {
  id: string;
  timestamp: string;
  category: string;
  text: string;
  agreement: boolean;
  latency_ms: number;
  primarySentiment: string;
  primaryConfidence: number;
  modelsSummary: string;
  aspectsSummary: string;
}

/* ───── Constants ───── */
const CATEGORIES = ['Home & Kitchen', 'Appliances', 'Sports & Outdoors'] as const;
const ALL_ASPECTS = ['Quality', 'Price', 'Delivery', 'Durability', 'Design', 'Usability'] as const;
const HISTORY_STORAGE_KEY = 'eci_live_predict_history_v1';

const EXAMPLES: { category: (typeof CATEGORIES)[number]; text: string }[] = [
  {
    category: 'Home & Kitchen',
    text: 'The stainless steel build quality is amazing and it looks sleek on the counter, but the lid cracked within a week and delivery was delayed.',
  },
  {
    category: 'Appliances',
    text: 'Absolutely love this blender! Easy to clean, quiet performance, and great value for the price.',
  },
  {
    category: 'Sports & Outdoors',
    text: "It's okay for light use. Does the job, nothing special. Price feels a bit high for the flimsy straps.",
  },
];

/* ───── Color helpers ───── */
const sentimentColor = (label: string) => {
  const l = label.toLowerCase();
  if (l === 'positive') {
    return {
      bg: 'var(--soft)',
      text: 'var(--a)',
      bar: 'var(--a)',
      border: 'var(--a)',
      highlightBg: 'rgba(15, 127, 134, 0.18)',
    };
  }
  if (l === 'negative') {
    return {
      bg: 'rgba(196, 81, 61, 0.15)',
      text: 'var(--a3)',
      bar: 'var(--a3)',
      border: 'var(--a3)',
      highlightBg: 'rgba(196, 81, 61, 0.18)',
    };
  }
  return {
    bg: 'rgba(227, 154, 45, 0.18)',
    text: 'var(--a2)',
    bar: 'var(--a2)',
    border: 'var(--a2)',
    highlightBg: 'rgba(227, 154, 45, 0.18)',
  };
};

/* ───── Phrase Highlight Helper ───── */
function renderHighlightedText(text: string, aspects: EnhancedAspectResult[]) {
  if (!aspects || aspects.length === 0) {
    return <span>{text}</span>;
  }

  // Collect matched keywords / supporting phrases sorted by length descending
  const phrases: { phrase: string; sentiment: string; aspect: string }[] = [];
  for (const a of aspects) {
    if (a.matched_keyword && a.matched_keyword.trim().length > 1) {
      phrases.push({
        phrase: a.matched_keyword.trim(),
        sentiment: a.sentiment,
        aspect: a.aspect,
      });
    }
  }

  if (phrases.length === 0) return <span>{text}</span>;

  const escaped = phrases
    .map((p) => p.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const match = phrases.find((p) => p.phrase.toLowerCase() === part.toLowerCase());
        if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
        const c = sentimentColor(match.sentiment);
        return (
          <mark
            key={idx}
            title={`${match.aspect}: ${match.sentiment}`}
            className="px-1.5 py-0.5 rounded-md font-semibold mx-0.5"
            style={{
              background: c.highlightBg,
              color: c.text,
              borderBottom: `2px solid ${c.bar}`,
            }}
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}

/* ───── Component ───── */
export const LivePredict: React.FC = () => {
  const { showToast } = useToast();
  const location = useLocation();
  const prefilled = (location.state as { prefilledReview?: string } | null)?.prefilledReview || '';
  const [text, setText] = useState(prefilled);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Home & Kitchen');
  const [autoPredict, setAutoPredict] = useState(true);
  const [result, setResult] = useState<EnhancedPredictResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const recordHistory = useCallback((res: EnhancedPredictResponse) => {
    const primary = res.models[0];
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: res.timestamp,
      category: res.category,
      text: res.text,
      agreement: res.agreement,
      latency_ms: res.latency_ms,
      primarySentiment: primary?.label ?? 'Neutral',
      primaryConfidence: primary?.confidence ?? 0,
      modelsSummary: res.models
        .map((m) => `${m.model}: ${m.label} (${Math.round(m.confidence * 100)}%)`)
        .join(' | '),
      aspectsSummary:
        res.aspects.length > 0
          ? res.aspects.map((a) => `${a.aspect}=${a.sentiment}`).join('; ')
          : 'None detected',
    };
    setHistory((prev) => {
      // Avoid duplicating identical consecutive entries from auto-predict
      if (prev.length > 0 && prev[0].text === entry.text && prev[0].category === entry.category) {
        return prev;
      }
      return [entry, ...prev].slice(0, 50);
    });
  }, []);

  const executePrediction = useCallback(
    async (inputText: string, selectedCategory: string, saveToHistory: boolean) => {
      const trimmed = inputText.trim();
      if (!trimmed) {
        setValidationError('Please enter a product review before predicting.');
        return;
      }
      if (trimmed.length < 3) {
        setValidationError('Review must be at least 3 characters long.');
        return;
      }
      setValidationError(null);

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await apiClient.post<EnhancedPredictResponse>(
          '/api/predict/enhanced',
          { text: trimmed, category: selectedCategory },
          { signal: controller.signal },
        );
        setResult(res.data);
        setError(null);
        if (saveToHistory) {
          recordHistory(res.data);
        }
      } catch (err: any) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
        const msg =
          err?.response?.data?.detail ||
          'Prediction failed. Verify the FastAPI backend is running on port 8000.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [recordHistory],
  );

  // Debounced auto-predict
  useEffect(() => {
    if (!autoPredict) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    const trimmed = text.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      setValidationError(null);
      setLoading(false);
      return;
    }
    if (trimmed.length < 3) {
      return;
    }

    timerRef.current = setTimeout(() => {
      executePrediction(trimmed, category, false);
    }, 450);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [text, category, autoPredict, executePrediction]);

  const handleManualPredict = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    executePrediction(text, category, true);
  };

  const handleExportCsv = () => {
    if (history.length === 0) return;
    const headers = [
      'Timestamp',
      'Category',
      'Review Text',
      'Primary Sentiment',
      'Confidence',
      'Agreement',
      'Latency (ms)',
      'Models Breakdown',
      'Aspects Breakdown',
    ];
    const escapeCsv = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = history.map((h) =>
      [
        h.timestamp,
        h.category,
        h.text,
        h.primarySentiment,
        `${Math.round(h.primaryConfidence * 100)}%`,
        h.agreement ? 'Agree' : 'Disagree',
        h.latency_ms,
        h.modelsSummary,
        h.aspectsSummary,
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sentiment_predictions_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const aspectMap = new Map<string, EnhancedAspectResult>();
  if (result) {
    for (const a of result.aspects) {
      aspectMap.set(a.aspect, a);
    }
  }

  return (
    <div className="max-w-[1080px] mx-auto animate-[fadeUp_0.5s_both] pb-12">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-[#172033] tracking-tight">
            ⚡ Live Sentiment &amp; ABSA Predictor
          </h1>
          <p className="text-[13px] text-[#68738a] mt-1">
            Multi-model inference (DistilBERT, Linear SVM, Logistic Regression) with aspect extraction, probability distributions, and phrase highlighting.
          </p>
        </div>

        {/* Auto-predict toggle */}
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3.5 py-2 rounded-xl bg-white/70 border border-[#e8ecf4] shadow-sm">
          <input
            type="checkbox"
            checked={autoPredict}
            onChange={(e) => setAutoPredict(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-[#d0d5dd] rounded-full peer peer-checked:bg-[#5965df] relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
          <span className="text-[12px] font-semibold text-[#172033]">
            Auto-predict while typing
          </span>
        </label>
      </div>

      {/* Input Card */}
      <div
        className="rounded-2xl p-5 mb-5"
        style={{
          background: 'rgba(255,255,255,0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid #e8ecf4',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <label className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px]">
            Customer Review Input
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-[#68738a]">Category:</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
              className="text-[12px] font-semibold text-[#172033] bg-[#f9fafb] border border-[#d0d5dd] rounded-lg px-3 py-1.5 outline-none focus:border-[#5965df]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (validationError) setValidationError(null);
          }}
          maxLength={2000}
          rows={4}
          placeholder="Type or paste an e-commerce product review here..."
          className="w-full rounded-xl px-4 py-3 text-[14px] outline-none resize-y transition-all"
          style={{
            background: '#f9fafb',
            border: validationError ? '1px solid #e45b70' : '1px solid #d0d5dd',
            color: '#172033',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#5965df';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(89,101,223,0.10)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = validationError ? '#e45b70' : '#d0d5dd';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />

        {validationError && (
          <p className="text-[12px] text-[#e11d48] mt-1.5 font-medium">{validationError}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#9aa3b5]">
              {text.length} / 2,000 characters
            </span>
            {loading && (
              <span className="text-[12px] text-[#5965df] font-semibold animate-pulse">
                Running multi-model inference...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {text && (
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setResult(null);
                  setError(null);
                  setValidationError(null);
                }}
                className="px-3.5 py-2 rounded-xl text-[12px] font-semibold text-[#68738a] bg-[#f1f3f9] hover:bg-[#e8ecf4] transition-colors"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleManualPredict}
              disabled={loading}
              className="px-5 py-2 rounded-[8px] text-[13px] font-bold text-white transition-all disabled:opacity-50"
              style={{
                background: 'var(--a)',
              }}
            >
              {loading ? 'Predicting...' : 'Predict sentiment'}
            </button>
          </div>
        </div>
      </div>

      {/* Example chips */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <span className="text-[11px] text-[#9aa3b5] font-bold tracking-wider">SAMPLE INPUTS:</span>
        {EXAMPLES.map((ex, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setCategory(ex.category);
              setText(ex.text);
              executePrediction(ex.text, ex.category, true);
            }}
            className="text-[12px] px-3 py-1.5 rounded-lg transition-colors bg-[#eef0ff] text-[#4d56c8] hover:bg-[#dde1ff]"
          >
            [{ex.category}] &ldquo;{ex.text.slice(0, 44)}…&rdquo;
          </button>
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="mb-5 p-3.5 rounded-xl flex items-start gap-2.5 text-[13px] animate-[fadeUp_0.3s_both]"
          style={{
            background: 'rgba(244,63,94,0.07)',
            border: '1px solid rgba(244,63,94,0.25)',
            color: '#e11d48',
          }}
        >
          <span className="text-base mt-[-1px]">⚠</span>
          <span>{error}</span>
        </div>
      )}

      {/* Empty state */}
      {!result && !error && !loading && (
        <div
          className="rounded-2xl p-12 text-center mb-6"
          style={{
            border: '2px dashed #d0d5dd',
            color: '#9aa3b5',
          }}
        >
          <div className="text-3xl mb-3">🔮</div>
          <p className="text-[14px] font-medium text-[#68738a]">
            Enter a product review above and click <strong>Predict Sentiment</strong> (or type with Auto-predict enabled).
          </p>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-5 animate-[fadeUp_0.35s_both]">
          {/* Status & Warning Chips + Copy / Single CSV */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="text-[12px] font-bold px-3.5 py-1.5 rounded-lg"
                style={{
                  background: result.agreement ? '#ecfdf3' : '#fffbeb',
                  color: result.agreement ? '#067647' : '#b45309',
                  border: `1px solid ${result.agreement ? '#a7f3d0' : '#fde68a'}`,
                }}
              >
                {result.agreement ? '✓ Models Agree' : '⚠ Models Disagree'}
              </span>
              <span className="text-[12px] font-mono font-semibold px-3.5 py-1.5 rounded-lg bg-[#f1f3f9] text-[#475467] border border-[#e8ecf4]">
                ⏱ {result.latency_ms} ms
              </span>
              <span className="text-[12px] font-semibold px-3.5 py-1.5 rounded-lg bg-[#eef0ff] text-[#4d56c8]">
                Category: {result.category}
              </span>
              {result.models.length < 3 && (
                <span className="text-[12px] font-medium px-3 py-1.5 rounded-lg bg-[#f9fafb] text-[#68738a] border border-[#e8ecf4]">
                  ℹ {result.models.length}/3 models active in current environment
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const summary = [
                    `Category: ${result.category}`,
                    `Review: ${result.text}`,
                    `Models: ${result.models.map((m) => `${m.model}=${m.label} (${Math.round(m.confidence * 100)}%)`).join(', ')}`,
                    `Aspects: ${result.aspects.map((a) => `${a.aspect}=${a.sentiment}`).join(', ') || 'None'}`,
                  ].join('\n');
                  navigator.clipboard?.writeText(summary);
                  showToast('Prediction summary copied to clipboard.', 'success');
                }}
                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-white border border-[#e8ecf4] text-[#475467] hover:bg-[#f9fafb]"
              >
                Copy Result
              </button>
              <button
                type="button"
                onClick={() => {
                  const headers = ['Timestamp', 'Category', 'Review', 'Model', 'Label', 'Confidence', 'Confidence Type', 'Aspects'];
                  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
                  const aspStr = result.aspects.map((a) => `${a.aspect}=${a.sentiment}`).join('; ');
                  const rows = result.models.map((m) =>
                    [result.timestamp, result.category, result.text, m.model, m.label, m.confidence, m.confidence_type ?? '', aspStr]
                      .map(esc)
                      .join(','),
                  );
                  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `prediction_${Date.now()}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                  showToast('Single prediction exported to CSV.', 'success');
                }}
                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#eef0ff] text-[#4d56c8] hover:bg-[#dde1ff]"
              >
                ⬇ Download CSV
              </button>
            </div>
          </div>

          {/* Warnings Banner */}
          {result.warnings && result.warnings.length > 0 && (
            <div
              className="p-3.5 rounded-xl flex items-start gap-2.5 text-[13px]"
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#92400e',
              }}
            >
              <span className="text-base">⚠</span>
              <div>
                <span className="font-bold">Analysis Warnings: </span>
                {result.warnings.join(' • ')}
              </div>
            </div>
          )}

          {/* Model Comparison Cards with Full Probability Distributions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {result.models.map((m) => {
              const c = sentimentColor(m.label);
              const pct = Math.round(m.confidence * 100);
              const posProb = Math.round((m.probabilities?.Positive ?? 0) * 100);
              const neuProb = Math.round((m.probabilities?.Neutral ?? 0) * 100);
              const negProb = Math.round((m.probabilities?.Negative ?? 0) * 100);

              return (
                <div
                  key={m.model}
                  className="rounded-2xl p-5"
                  style={{
                    background: 'rgba(255,255,255,0.78)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    border: '1px solid #e8ecf4',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px]">
                      {m.model}
                    </span>
                    <span
                      className="text-[12px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{ background: c.bg, color: c.text }}
                    >
                      {m.label}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-[12px] text-[#68738a] font-medium">Confidence</span>
                    <span className="text-[26px] font-bold text-[#172033] tracking-tight">
                      {pct}%
                    </span>
                  </div>
                  <div className="text-[10px] text-[#9aa3b5] mb-3 text-right">
                    {m.confidence_type === 'calibrated_proba'
                      ? 'Calibrated probabilities'
                      : m.confidence_type === 'uncalibrated_decision_softmax'
                        ? 'Uncalibrated decision softmax'
                        : 'Transformer softmax'}
                  </div>

                  {/* Positive / Neutral / Negative Probability Bars */}
                  <div className="space-y-2 pt-3 border-t border-[#f1f3f9]">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-[#067647]">Positive</span>
                        <span className="font-mono text-[#475467]">{posProb}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#f1f3f9] overflow-hidden">
                        <div className="h-full rounded-full bg-[#10b981] transition-all duration-500" style={{ width: `${posProb}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-[#b45309]">Neutral</span>
                        <span className="font-mono text-[#475467]">{neuProb}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#f1f3f9] overflow-hidden">
                        <div className="h-full rounded-full bg-[#f59e0b] transition-all duration-500" style={{ width: `${neuProb}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-semibold text-[#b42318]">Negative</span>
                        <span className="font-mono text-[#475467]">{negProb}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#f1f3f9] overflow-hidden">
                        <div className="h-full rounded-full bg-[#f43f5e] transition-all duration-500" style={{ width: `${negProb}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Highlighted Influential Phrases */}
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'rgba(255,255,255,0.78)',
              backdropFilter: 'blur(16px)',
              border: '1px solid #e8ecf4',
            }}
          >
            <div className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px] mb-2">
              Key Phrases Influencing Aspect Sentiment
            </div>
            <p className="text-[14px] leading-relaxed text-[#172033] bg-[#f9fafb] p-3.5 rounded-xl border border-[#f1f3f9]">
              {renderHighlightedText(result.text, result.aspects)}
            </p>
            {result.aspects.length === 0 && (
              <p className="text-[12px] text-[#68738a] mt-2">
                No explicit aspect keywords matched in this review. Sentiment is inferred from overall context.
              </p>
            )}
          </div>

          {/* 6-Aspect Breakdown */}
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'rgba(255,255,255,0.78)',
              backdropFilter: 'blur(16px)',
              border: '1px solid #e8ecf4',
            }}
          >
            <div className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px] mb-4">
              Aspect-Based Sentiment Breakdown (6 Core Dimensions)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ALL_ASPECTS.map((aspectName) => {
                const found = aspectMap.get(aspectName);
                if (!found) {
                  return (
                    <div
                      key={aspectName}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-[#f9fafb]/60 border border-[#f1f3f9] opacity-65"
                    >
                      <span className="text-[13px] font-semibold text-[#68738a]">{aspectName}</span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f1f3f9] text-[#9aa3b5]">
                        Not Mentioned
                      </span>
                    </div>
                  );
                }

                const c = sentimentColor(found.sentiment);
                const pct = Math.round(found.confidence * 100);
                return (
                  <div
                    key={aspectName}
                    className="p-3.5 rounded-xl bg-[#f9fafb] border border-[#e8ecf4]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[13px] font-bold text-[#172033]">{aspectName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-[#68738a]">{pct}%</span>
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                          style={{ background: c.bg, color: c.text }}
                        >
                          {found.sentiment}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#e8ecf4] overflow-hidden mb-2">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.bar }} />
                    </div>
                    <div className="text-[11px] text-[#68738a]">
                      <span className="font-semibold text-[#475467]">Keyword:</span> &ldquo;{found.matched_keyword}&rdquo;
                      {found.supporting_text && (
                        <>
                          {' • '}
                          <span className="italic">&ldquo;{found.supporting_text}&rdquo;</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Prediction History & CSV Export */}
      <div
        className="rounded-2xl p-5 mt-6"
        style={{
          background: 'rgba(255,255,255,0.75)',
          backdropFilter: 'blur(16px)',
          border: '1px solid #e8ecf4',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[14px] font-bold text-[#172033]">
              Prediction History ({history.length})
            </h2>
            <p className="text-[12px] text-[#68738a]">
              Click &ldquo;Predict Sentiment&rdquo; to log predictions and export results to CSV.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Clear all saved prediction history?')) {
                      setHistory([]);
                      showToast('Prediction history cleared.', 'info');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#68738a] bg-[#f1f3f9] hover:bg-[#e8ecf4]"
                >
                  Clear History
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold text-[#4d56c8] bg-[#eef0ff] hover:bg-[#dde1ff]"
                >
                  ⬇ Export CSV
                </button>
              </>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <p className="text-[12px] text-[#9aa3b5] py-4 text-center">
            No saved predictions yet. Submit a review using Predict Sentiment to build your history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#e8ecf4] text-[#9aa3b5] uppercase text-[10px] tracking-wider">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Review</th>
                  <th className="py-2 pr-3">Primary</th>
                  <th className="py-2 pr-3">Agreement</th>
                  <th className="py-2 pr-3">Aspects</th>
                  <th className="py-2 text-right">Latency</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 10).map((item) => {
                  const c = sentimentColor(item.primarySentiment);
                  return (
                    <tr key={item.id} className="border-b border-[#f1f3f9] last:border-0">
                      <td className="py-2.5 pr-3 font-medium text-[#475467] whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-2.5 pr-3 text-[#172033] max-w-[260px] truncate">
                        {item.text}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className="px-2 py-0.5 rounded-full font-bold text-[11px]"
                          style={{ background: c.bg, color: c.text }}
                        >
                          {item.primarySentiment} ({Math.round(item.primaryConfidence * 100)}%)
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {item.agreement ? (
                          <span className="text-[#067647] font-semibold">Agree</span>
                        ) : (
                          <span className="text-[#b45309] font-semibold">Disagree</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-[#68738a] max-w-[200px] truncate">
                        {item.aspectsSummary}
                      </td>
                      <td className="py-2.5 text-right font-mono text-[#68738a] whitespace-nowrap">
                        {item.latency_ms} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
