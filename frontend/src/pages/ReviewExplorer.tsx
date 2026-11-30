import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, ReviewItem, Sentiment } from '../lib/api';
import { GlassCard } from '../components/GlassCard';
import { SentimentPill } from '../components/SentimentPill';
import { exportToCsv, exportToJson } from '../lib/export';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Zap,
  Layers,
  Star,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';

export const ReviewExplorer: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Query state
  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const [activeSearch, setActiveSearch] = useState(() => searchParams.get('q') || '');
  const [domainFilter, setDomainFilter] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [aspectFilter, setAspectFilter] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'rating_desc' | 'rating_asc'>('default');
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    if (qParam && qParam !== activeSearch) {
      setSearchInput(qParam);
      setActiveSearch(qParam);
      setPage(1);
    }
  }, [searchParams, activeSearch]);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['reviews', domainFilter, sentimentFilter, aspectFilter, activeSearch, page, pageSize],
    queryFn: () =>
      api.getReviews({
        domain: domainFilter || undefined,
        sentiment: sentimentFilter || undefined,
        aspect: aspectFilter || undefined,
        q: activeSearch || undefined,
        page,
        page_size: pageSize,
      }),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearch('');
    setDomainFilter('');
    setSentimentFilter('');
    setAspectFilter('');
    setPage(1);
  };

  const handleAnalyzeInPredictor = (text: string) => {
    navigate('/live-predict', { state: { prefilledReview: text } });
  };

  const handleExportCsv = () => {
    if (!data || !data.items || data.items.length === 0) return;
    const rows = data.items.map((r) => ({
      id: r.id,
      domain: r.domain,
      rating: r.rating,
      sentiment: r.sentiment,
      text: r.text,
      aspects: JSON.stringify(r.aspects),
    }));
    exportToCsv(`Review_Explorer_Page_${page}.csv`, rows);
  };

  const handleExportJson = () => {
    if (!data || !data.items) return;
    exportToJson(`Review_Explorer_Page_${page}.json`, data);
  };

  const domains = [
    { label: 'All Domains', value: '' },
    { label: 'Home & Kitchen', value: 'home_kitchen' },
    { label: 'Appliances', value: 'appliances' },
    { label: 'Sports & Outdoors', value: 'sports_outdoors' },
  ];

  const sentiments = [
    { label: 'All Sentiments', value: '' },
    { label: 'Positive (4-5★)', value: 'POSITIVE' },
    { label: 'Neutral (3★)', value: 'NEUTRAL' },
    { label: 'Negative (1-2★)', value: 'NEGATIVE' },
  ];

  const aspects = [
    'All Aspects',
    'Quality',
    'Price',
    'Delivery',
    'Durability',
    'Design',
    'Usability',
  ];

  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  const sortedItems = useMemo(() => {
    if (!data?.items) return [];
    const copy = [...data.items];
    if (sortBy === 'rating_desc') copy.sort((a, b) => b.rating - a.rating);
    if (sortBy === 'rating_asc') copy.sort((a, b) => a.rating - b.rating);
    return copy;
  }, [data?.items, sortBy]);

  return (
    <div className="space-y-6 animate-fadeUp">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs uppercase tracking-wider text-indigo-600 font-semibold mb-1 flex items-center gap-2">
            <span>Corpus Data Explorer</span>
            {isFetching && (
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin inline" />
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <span>Review Explorer</span>
            <span className="text-xs font-mono font-normal px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700">
              45,000 Balanced Corpus
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={!data || data.items.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 shadow-sm transition-colors disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportJson}
            disabled={!data || data.items.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 shadow-sm transition-colors disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5 text-indigo-600" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar Card */}
      <GlassCard className="p-5 space-y-4">
        {/* Search Input Row */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by keywords (e.g. 'stopped working', 'clean', 'broken packaging')..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-mono font-bold hover:bg-indigo-700 transition-colors shrink-0 shadow-sm"
          >
            Search
          </button>
          {(activeSearch || domainFilter || sentimentFilter || aspectFilter) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="p-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors shrink-0 shadow-sm"
              title="Reset all filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Domain Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Domain</label>
            <select
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-medium focus:outline-none focus:border-indigo-500"
            >
              {domains.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sentiment Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sentiment Class</label>
            <select
              value={sentimentFilter}
              onChange={(e) => {
                setSentimentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-medium focus:outline-none focus:border-indigo-500"
            >
              {sentiments.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Aspect Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Product Aspect</label>
            <select
              value={aspectFilter}
              onChange={(e) => {
                setAspectFilter(e.target.value === 'All Aspects' ? '' : e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-medium focus:outline-none focus:border-indigo-500"
            >
              {aspects.map((a) => (
                <option key={a} value={a === 'All Aspects' ? '' : a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Results Header with Match Count */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
        <div>
          {isLoading ? (
            <span>Loading reviews...</span>
          ) : data ? (
            <span>
              Showing <strong className="text-slate-900">{data.items.length}</strong> of{' '}
              <strong className="text-slate-900">{data.total.toLocaleString()}</strong> reviews
              {activeSearch && ` matching "${activeSearch}"`}
            </span>
          ) : null}
        </div>

        {/* Page Size Selector */}
        <div className="flex items-center gap-2">
          <span>Per page:</span>
          {[10, 20, 50].map((size) => (
            <button
              key={size}
              onClick={() => {
                setPageSize(size);
                setPage(1);
              }}
              className={`px-2.5 py-0.5 rounded text-xs transition-colors ${
                pageSize === size
                  ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Review Cards List */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-xl" />
          ))}
        </div>
      ) : isError || !data || data.items.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Layers className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 mb-1">No matching reviews found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
            Try adjusting your search terms or clearing active domain and sentiment filters.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-mono font-semibold"
          >
            Clear Filters
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'rating_desc' | 'rating_asc')}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700"
            >
              <option value="default">Sort: Default Order</option>
              <option value="rating_desc">Sort: Highest Rating</option>
              <option value="rating_asc">Sort: Lowest Rating</option>
            </select>
          </div>
          {sortedItems.map((review) => {
            const hasAspects = Object.keys(review.aspects).length > 0;
            const sortedItems = useMemo(() => {
    if (!data?.items) return [];
    const copy = [...data.items];
    if (sortBy === 'rating_desc') copy.sort((a, b) => b.rating - a.rating);
    if (sortBy === 'rating_asc') copy.sort((a, b) => a.rating - b.rating);
    return copy;
  }, [data?.items, sortBy]);

  return (
              <GlassCard
                key={review.id}
                className="p-5 border border-slate-200/80 hover:border-indigo-200 transition-all space-y-3"
              >
                {/* Review Card Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono text-indigo-700 font-semibold px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200">
                      {review.id}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 uppercase">
                      {review.domain.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-0.5 text-amber-500 text-xs">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            idx < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <SentimentPill sentiment={review.sentiment} size="sm" />
                    <button
                      onClick={() => setSelectedReview(review)}
                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-mono text-slate-700 transition-colors"
                    >
                      Details
                    </button>
                    <button
                      onClick={() => handleAnalyzeInPredictor(review.text)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-[11px] font-mono text-indigo-700 transition-colors"
                      title="Run live inference on this review"
                    >
                      <Zap className="w-3 h-3 text-indigo-600" />
                      <span>Test Live</span>
                    </button>
                  </div>
                </div>

                {/* Review Text */}
                <p className="text-xs text-slate-700 leading-relaxed font-sans">
                  {review.text}
                </p>

                {/* Aspect Tags */}
                {hasAspects && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase mr-1">
                      Detected Aspects:
                    </span>
                    {Object.entries(review.aspects).map(([asp, sent]) => (
                      <span
                        key={asp}
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                          sent === 'POSITIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : sent === 'NEGATIVE'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        <span>{asp}:</span>
                        <strong className="uppercase">{sent}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {data && totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs font-mono">
          <div className="text-slate-500">
            Page <strong className="text-slate-900">{page}</strong> of{' '}
            <strong className="text-slate-900">{totalPages}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 shadow-sm transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 shadow-sm transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {/* Review Details Modal */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono text-indigo-600 font-bold">{selectedReview.id}</span>
                <span className="mx-2 text-slate-300">•</span>
                <span className="text-xs font-semibold text-slate-500 uppercase">{selectedReview.domain}</span>
              </div>
              <SentimentPill sentiment={selectedReview.sentiment} size="sm" />
            </div>
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed max-h-60 overflow-y-auto">
              {selectedReview.text}
            </p>
            {Object.keys(selectedReview.aspects).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(selectedReview.aspects).map(([k, v]) => (
                  <span key={k} className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {k}: <strong>{v}</strong>
                  </span>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  const txt = selectedReview.text;
                  setSelectedReview(null);
                  navigate('/live-predict', { state: { prefilledReview: txt } });
                }}
                className="px-4 py-2 rounded-xl bg-[#5965df] text-white text-xs font-semibold"
              >
                Analyze in Live Predictor
              </button>
              <button
                onClick={() => setSelectedReview(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
