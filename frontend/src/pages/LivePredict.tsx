import React, { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '../lib/api';

/* ───── Types ───── */
interface ModelResult {
  model: string;
  label: string;
  confidence: number;
}
interface AspectResult {
  aspect: string;
  sentiment: string;
  confidence: number;
}
interface PredictLiveResponse {
  text: string;
  models: ModelResult[];
  aspects: AspectResult[];
  latency_ms: number;
  agreement: boolean;
}

/* ───── Color helpers ───── */
const sentimentColor = (label: string) => {
  const l = label.toLowerCase();
  if (l === 'positive') return { bg: '#ecfdf3', text: '#067647', bar: '#10b981' };
  if (l === 'negative') return { bg: '#fef3f2', text: '#b42318', bar: '#f43f5e' };
  return { bg: '#fffbeb', text: '#b45309', bar: '#f59e0b' };
};

/* ───── Example chips ───── */
const EXAMPLES = [
  'The battery life is amazing but the screen cracked within a week. Very disappointed with build quality.',
  'Absolutely love it! Delivery was fast and the quality is exactly what I expected.',
  "It's okay. Does the job, nothing special. Price is a bit high for what you get.",
];

/* ───── Component ───── */
export const LivePredict: React.FC = () => {
  const [text, setText] = useState('');
  const [result, setResult] = useState<PredictLiveResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Debounced fetch */
  const fetchPrediction = useCallback((value: string) => {
    // Cancel any in-flight request
    if (abortRef.current) abortRef.current.abort();
    if (timerRef.current) clearTimeout(timerRef.current);

    const trimmed = value.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    timerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await apiClient.post<PredictLiveResponse>(
          '/api/predict/live',
          { text: trimmed },
          { signal: controller.signal },
        );
        setResult(res.data);
        setError(null);
      } catch (err: any) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
        setError('Prediction failed. Is the backend running?');
        setResult(null);
      } finally {
        setLoading(false);
      }
    }, 400);
  }, []);

  useEffect(() => {
    fetchPrediction(text);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [text, fetchPrediction]);

  return (
    <div className="max-w-[960px] mx-auto animate-[fadeUp_0.5s_both]">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-[22px] font-bold text-[#172033] tracking-tight">
          ⚡ Live Predictor
        </h1>
        <p className="text-[13px] text-[#68738a] mt-1">
          Type a review to see real-time sentiment from all three models plus aspect-level breakdown.
        </p>
      </div>

      {/* Textarea card */}
      <div
        className="rounded-2xl p-5 mb-5"
        style={{
          background: 'rgba(255,255,255,0.70)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid #e8ecf4',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <label className="block text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px] mb-2">
          Customer Review
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="Type or paste a product review here…"
          className="w-full rounded-xl px-4 py-3 text-[14px] outline-none resize-none transition-all"
          style={{
            background: '#f9fafb',
            border: '1px solid #d0d5dd',
            color: '#172033',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#5965df';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(89,101,223,0.10)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = '#d0d5dd';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
        <div className="flex items-center justify-between mt-2">
          <span className="text-[11px] text-[#9aa3b5]">
            {text.length} / 2,000 characters
          </span>
          {loading && (
            <span className="text-[11px] text-[#5965df] font-semibold animate-pulse">
              Analyzing…
            </span>
          )}
        </div>
      </div>

      {/* Example chips */}
      <div className="flex flex-wrap gap-2 mb-5">
        <span className="text-[11px] text-[#9aa3b5] font-semibold mt-1 mr-1">TRY:</span>
        {EXAMPLES.map((ex, i) => (
          <button
            key={i}
            onClick={() => setText(ex)}
            className="text-[12px] px-3 py-1.5 rounded-lg transition-colors"
            style={{
              background: '#eef0ff',
              color: '#4d56c8',
              border: '1px solid transparent',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#dde1ff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#eef0ff';
            }}
          >
            "{ex.slice(0, 55)}…"
          </button>
        ))}
      </div>

      {/* Error state */}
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
          className="rounded-2xl p-12 text-center"
          style={{
            border: '2px dashed #d0d5dd',
            color: '#9aa3b5',
          }}
        >
          <div className="text-3xl mb-3">🔮</div>
          <p className="text-[14px] font-medium">
            Start typing to see predictions appear in real time.
          </p>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="animate-[fadeUp_0.35s_both]">
          {/* Model cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {result.models.map((m) => {
              const c = sentimentColor(m.label);
              const pct = Math.round(m.confidence * 100);
              return (
                <div
                  key={m.model}
                  className="rounded-2xl p-5"
                  style={{
                    background: 'rgba(255,255,255,0.70)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    border: '1px solid #e8ecf4',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                >
                  <div className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px] mb-3">
                    {m.model}
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-[12px] font-bold px-3 py-1 rounded-full"
                      style={{ background: c.bg, color: c.text }}
                    >
                      {m.label}
                    </span>
                    <span className="text-[26px] font-bold text-[#172033] tracking-tight">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-[6px] rounded-full bg-[#f1f3f9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: c.bar,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Agreement + Latency chips */}
          <div className="flex flex-wrap gap-3 mb-5">
            <span
              className="text-[12px] font-bold px-3.5 py-1.5 rounded-lg"
              style={{
                background: result.agreement ? '#ecfdf3' : '#fffbeb',
                color: result.agreement ? '#067647' : '#b45309',
                border: `1px solid ${result.agreement ? '#a7f3d0' : '#fde68a'}`,
              }}
            >
              {result.agreement ? '✓ All models agree' : '⚠ Models disagree'}
            </span>
            <span
              className="text-[12px] font-mono font-semibold px-3.5 py-1.5 rounded-lg"
              style={{
                background: '#f1f3f9',
                color: '#475467',
                border: '1px solid #e8ecf4',
              }}
            >
              {result.latency_ms} ms
            </span>
          </div>

          {/* Aspect breakdown */}
          {result.aspects.length > 0 && (
            <div
              className="rounded-2xl p-5"
              style={{
                background: 'rgba(255,255,255,0.70)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                border: '1px solid #e8ecf4',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div className="text-[11px] font-bold text-[#9aa3b5] uppercase tracking-[1px] mb-4">
                Aspect Breakdown
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.aspects.map((a) => {
                  const c = sentimentColor(a.sentiment);
                  const pct = Math.round(a.confidence * 100);
                  return (
                    <div
                      key={a.aspect}
                      className="flex items-center gap-3 p-3 rounded-xl"
                      style={{ background: '#f9fafb', border: '1px solid #f1f3f9' }}
                    >
                      <span className="text-[13px] font-semibold text-[#172033] w-[85px] shrink-0">
                        {a.aspect}
                      </span>
                      <div className="flex-1 h-[5px] rounded-full bg-[#e8ecf4] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: c.bar }}
                        />
                      </div>
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0"
                        style={{ background: c.bg, color: c.text }}
                      >
                        {a.sentiment}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
