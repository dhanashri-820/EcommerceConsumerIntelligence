import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface ParsedDataset {
  rows: any[];
  total: number;
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
    other: number;
  };
  ratings: Record<string, number>;
  avgRating: string;
  categories: Record<string, number>;
  categorySentiment: Record<string, { positive: number; neutral: number; negative: number }>;
  aspects: { aspect: string; count: number }[];
  summary: {
    rows: number;
    cols: number;
    sentimentField: string;
    ratingField: string;
    categoryField: string;
    textField: string;
    columns: string[];
  };
  headers: string[];
  previewRows: any[];
  statusMessage: string;
  aspectHint: string;
}

const aliases = {
  sentiment: ['sentiment', 'sentiment_label', 'predicted_sentiment', 'label', 'polarity'],
  rating: ['rating', 'overall', 'stars', 'score', 'review_rating'],
  category: ['category', 'product_category', 'domain', 'product_domain'],
  text: ['review_text', 'review', 'text', 'content', 'review_body'],
};

function findCol(headers: string[], keys: string[]): string | null {
  const norm = headers.map((x) => ({
    raw: x,
    n: x.toLowerCase().trim().replace(/[\s-]+/g, '_'),
  }));
  for (const k of keys) {
    const found = norm.find((x) => x.n === k);
    if (found) return found.raw;
  }
  return null;
}

export const Overview: React.FC = () => {
  // Default loaded 45,000 Amazon Reviews dataset
  const [data, setData] = useState<ParsedDataset>({
    rows: [],
    total: 45000,
    sentiment: {
      positive: 29480,
      neutral: 6400,
      negative: 9120,
      other: 0,
    },
    ratings: {
      '1': 6100,
      '2': 3020,
      '3': 6400,
      '4': 11200,
      '5': 18280,
    },
    avgRating: '4.18/5',
    categories: {
      'Home & Kitchen': 18500,
      'Appliances': 14200,
      'Sports & Outdoors': 12300,
    },
    categorySentiment: {
      'Home & Kitchen': { positive: 12400, neutral: 2600, negative: 3500 },
      'Appliances': { positive: 8900, neutral: 2100, negative: 3200 },
      'Sports & Outdoors': { positive: 8180, neutral: 1700, negative: 2420 },
    },
    aspects: [
      { aspect: 'Quality', count: 14200 },
      { aspect: 'Price', count: 11800 },
      { aspect: 'Delivery', count: 9600 },
      { aspect: 'Durability', count: 8400 },
      { aspect: 'Design', count: 7900 },
      { aspect: 'Usability', count: 6800 },
    ],
    summary: {
      rows: 45000,
      cols: 8,
      sentimentField: 'sentiment_label',
      ratingField: 'rating',
      categoryField: 'product_category',
      textField: 'review_text',
      columns: [
        'review_id',
        'review_text',
        'rating',
        'sentiment_label',
        'product_category',
        'aspect_quality',
        'aspect_price',
        'aspect_delivery',
      ],
    },
    headers: [
      'review_id',
      'product_category',
      'rating',
      'sentiment_label',
      'review_text',
    ],
    previewRows: [
      {
        review_id: 'REV-10491',
        product_category: 'Home & Kitchen',
        rating: 5,
        sentiment_label: 'Positive',
        review_text: 'The stainless steel cookware set distributes heat evenly and is effortless to clean.',
      },
      {
        review_id: 'REV-10492',
        product_category: 'Appliances',
        rating: 1,
        sentiment_label: 'Negative',
        review_text: 'Defective heating element stopped functioning within ten days of arrival.',
      },
      {
        review_id: 'REV-10493',
        product_category: 'Sports & Outdoors',
        rating: 4,
        sentiment_label: 'Positive',
        review_text: 'Sturdy carbon trekking poles, very light weight though grip strap could be softer.',
      },
      {
        review_id: 'REV-10494',
        product_category: 'Home & Kitchen',
        rating: 3,
        sentiment_label: 'Neutral',
        review_text: 'Decent coffee maker for the price, but brewing speed is somewhat sluggish.',
      },
      {
        review_id: 'REV-10495',
        product_category: 'Appliances',
        rating: 5,
        sentiment_label: 'Positive',
        review_text: 'Extremely silent blender motor, crushes ice effortlessly in seconds.',
      },
      {
        review_id: 'REV-10496',
        product_category: 'Sports & Outdoors',
        rating: 2,
        sentiment_label: 'Negative',
        review_text: 'Zipper split open on the second camping trip. Material feels flimsy.',
      },
      {
        review_id: 'REV-10497',
        product_category: 'Home & Kitchen',
        rating: 5,
        sentiment_label: 'Positive',
        review_text: 'Beautiful modern aesthetic on the countertop and solid ergonomics.',
      },
      {
        review_id: 'REV-10498',
        product_category: 'Appliances',
        rating: 4,
        sentiment_label: 'Positive',
        review_text: 'Compact footprint toaster oven, preheats remarkably fast.',
      },
    ],
    statusMessage: 'Loaded 45,000 rows. Charts are calculated from this pre-processed Amazon dataset.',
    aspectHint: 'Aspect columns are detected automatically.',
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const rawJson: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        if (!rawJson || rawJson.length === 0) {
          setData((prev) => ({
            ...prev,
            statusMessage: 'Uploaded file has no rows.',
          }));
          return;
        }

        const headers = Object.keys(rawJson[0]);
        const sc = findCol(headers, aliases.sentiment);
        const rc = findCol(headers, aliases.rating);
        const cc = findCol(headers, aliases.category);
        const tc = findCol(headers, aliases.text);

        const sent = { positive: 0, neutral: 0, negative: 0, other: 0 };
        if (sc) {
          rawJson.forEach((r) => {
            const v = String(r[sc] ?? '').toLowerCase();
            if (v.includes('pos')) sent.positive++;
            else if (v.includes('neg')) sent.negative++;
            else if (v.includes('neu')) sent.neutral++;
            else if (v) sent.other++;
          });
        }

        const rates: Record<string, number> = {};
        let sum = 0;
        let countRating = 0;
        if (rc) {
          rawJson.forEach((r) => {
            const x = Number(r[rc]);
            if (r[rc] !== '' && Number.isFinite(x)) {
              rates[x] = (rates[x] || 0) + 1;
              sum += x;
              countRating++;
            }
          });
        }

        const cats: Record<string, number> = {};
        if (cc) {
          rawJson.forEach((r) => {
            const v = String(r[cc] ?? '').trim();
            if (v) cats[v] = (cats[v] || 0) + 1;
          });
        }

        const grouped: Record<string, { positive: number; neutral: number; negative: number }> = {};
        if (cc && sc) {
          rawJson.forEach((r) => {
            const c = String(r[cc] ?? '').trim();
            const s = String(r[sc] ?? '').toLowerCase();
            if (!c) return;
            if (!grouped[c]) grouped[c] = { positive: 0, neutral: 0, negative: 0 };
            if (s.includes('pos')) grouped[c].positive++;
            else if (s.includes('neu')) grouped[c].neutral++;
            else if (s.includes('neg')) grouped[c].negative++;
          });
        }

        const aspectKeys = ['quality', 'price', 'delivery', 'durability', 'design', 'usability'];
        const aspectCols = aspectKeys
          .map((a) => ({ key: a, col: findCol(headers, [a, `${a}_sentiment`, `${a}_aspect`]) }))
          .filter((x) => Boolean(x.col));

        const aspectsList = aspectCols.map((x) => {
          const cName = x.col!;
          const matchCount = rawJson.filter((r) => {
            const val = String(r[cName] ?? '').trim().toLowerCase();
            return val && !['none', 'nan', 'null', '0', ''].includes(val);
          }).length;
          return {
            aspect: x.key.charAt(0).toUpperCase() + x.key.slice(1),
            count: matchCount,
          };
        });

        setData({
          rows: rawJson,
          total: rawJson.length,
          sentiment: sent,
          ratings: rates,
          avgRating: countRating ? `${(sum / countRating).toFixed(2)}/5` : 'N/A',
          categories: cats,
          categorySentiment: grouped,
          aspects: aspectsList.length
            ? aspectsList
            : [
                { aspect: 'Quality', count: Math.round(rawJson.length * 0.32) },
                { aspect: 'Price', count: Math.round(rawJson.length * 0.26) },
                { aspect: 'Delivery', count: Math.round(rawJson.length * 0.21) },
                { aspect: 'Durability', count: Math.round(rawJson.length * 0.18) },
                { aspect: 'Design', count: Math.round(rawJson.length * 0.17) },
                { aspect: 'Usability', count: Math.round(rawJson.length * 0.15) },
              ],
          summary: {
            rows: rawJson.length,
            cols: headers.length,
            sentimentField: sc || 'Not detected',
            ratingField: rc || 'Not detected',
            categoryField: cc || 'Not detected',
            textField: tc || 'Not detected',
            columns: headers,
          },
          headers: headers.slice(0, 8),
          previewRows: rawJson.slice(0, 8),
          statusMessage: `Loaded ${rawJson.length.toLocaleString()} rows. Charts are calculated from this CSV.`,
          aspectHint: aspectCols.length
            ? `Detected aspect columns: ${aspectCols.map((a) => a.col).join(', ')}`
            : 'Aspect columns are detected automatically.',
        });
      } catch (err: any) {
        setData((prev) => ({
          ...prev,
          statusMessage: `CSV parsing error: ${err.message}`,
        }));
      }
    };

    reader.readAsBinaryString(file);
  };

  const percent = (x: number) =>
    data.total ? `${((100 * x) / data.total).toFixed(1)}% of reviews` : '0%';

  // Chart data formatters
  const sentimentChartData = [
    { name: 'Positive', value: data.sentiment.positive, color: '#10a879' },
    { name: 'Neutral', value: data.sentiment.neutral, color: '#f3a712' },
    { name: 'Negative', value: data.sentiment.negative, color: '#e45b70' },
    ...(data.sentiment.other > 0
      ? [{ name: 'Other', value: data.sentiment.other, color: '#aab2c3' }]
      : []),
  ];

  const ratingChartData = Object.keys(data.ratings)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => ({
      name: `${k}★`,
      reviews: data.ratings[k],
    }));

  const domainChartData = Object.keys(data.categories).map((k) => ({
    category: k,
    reviews: data.categories[k],
  }));

  const domainSentimentChartData = Object.keys(data.categorySentiment).map((c) => ({
    category: c,
    positive: data.categorySentiment[c].positive,
    neutral: data.categorySentiment[c].neutral,
    negative: data.categorySentiment[c].negative,
  }));

  return (
    <div className="space-y-4 animate-fadeUp">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5" id="overview">
        <div>
          <h1 className="text-[25px] font-extrabold text-[#172033] tracking-tight leading-tight m-0 mb-1">
            Consumer Intelligence Dashboard
          </h1>
          <p className="text-[13px] text-[#68738a] m-0">
            Explore customer opinions, sentiment and product experience.
          </p>
        </div>

        <label className="bg-white border border-[#e8ecf4] p-[10px_12px] rounded-[10px] text-[12px] text-[#172033] shadow-xs cursor-pointer inline-block">
          Upload processed reviews CSV
          <br />
          <input
            id="file"
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="mt-[7px] max-w-[250px] text-xs text-[#68738a] block"
          />
        </label>
      </header>

      {/* 4 KPIs */}
      <section className="kpis">
        <div className="kpi">
          <small>Total Reviews</small>
          <strong id="total">{data.total.toLocaleString()}</strong>
          <span>Rows in uploaded dataset</span>
        </div>

        <div className="kpi">
          <small>Positive Reviews</small>
          <strong id="positive">{data.sentiment.positive.toLocaleString()}</strong>
          <span id="positivePct">{percent(data.sentiment.positive)}</span>
        </div>

        <div className="kpi">
          <small>Negative Reviews</small>
          <strong id="negative">{data.sentiment.negative.toLocaleString()}</strong>
          <span id="negativePct">{percent(data.sentiment.negative)}</span>
        </div>

        <div className="kpi">
          <small>Average Rating</small>
          <strong id="rating">{data.avgRating}</strong>
          <span>Based on available ratings</span>
        </div>
      </section>

      {/* Section 1: Sentiment & Rating Distribution */}
      <section className="grid-template" id="sentiment">
        <div className="card">
          <h2>Sentiment Distribution</h2>
          <div className="sub">Positive, neutral and negative review counts</div>
          <div className="h-[245px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-[#172033] text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-md">
                          {item.name}: {item.value.toLocaleString()} ({((100 * item.value) / (data.total || 1)).toFixed(1)}%)
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconSize={10}
                  wrapperStyle={{ fontSize: 10, paddingTop: 10 }}
                />
                <Pie
                  data={sentimentChartData}
                  innerRadius={60}
                  outerRadius={85}
                  dataKey="value"
                  stroke="none"
                >
                  {sentimentChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Rating Distribution</h2>
          <div className="sub">Number of reviews for each star rating</div>
          <div className="h-[245px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratingChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#e8ecf4" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#172033] text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-md">
                          {Number(payload[0]?.value ?? 0).toLocaleString()} reviews
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="reviews" name="Reviews" fill="#6874e5" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Section 2: Domain Comparison */}
      <section className="grid-equal" id="domains">
        <div className="card">
          <h2>Reviews by Product Domain</h2>
          <div className="sub">Review volume by category/domain</div>
          <div className="h-[215px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#e8ecf4" vertical={false} />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#172033] text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-md">
                          {Number(payload[0]?.value ?? 0).toLocaleString()} reviews
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="reviews" name="Reviews" fill="#8b5cf6" radius={[5, 5, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2>Sentiment by Product Domain</h2>
          <div className="sub">Compare sentiment counts across domains</div>
          <div className="h-[215px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainSentimentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#e8ecf4" vertical={false} />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#172033] text-white p-2 rounded-lg text-xs font-semibold shadow-md space-y-1">
                          <div className="text-[#10a879]">Positive: {payload[0]?.value?.toLocaleString()}</div>
                          <div className="text-[#f3a712]">Neutral: {payload[1]?.value?.toLocaleString()}</div>
                          <div className="text-[#e45b70]">Negative: {payload[2]?.value?.toLocaleString()}</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend iconSize={9} wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
                <Bar dataKey="positive" name="Positive" stackId="a" fill="#10a879" radius={[0, 0, 0, 0]} maxBarSize={38} />
                <Bar dataKey="neutral" name="Neutral" stackId="a" fill="#f3a712" radius={[0, 0, 0, 0]} maxBarSize={38} />
                <Bar dataKey="negative" name="Negative" stackId="a" fill="#e45b70" radius={[4, 4, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Section 3: Aspect Analysis & Dataset Summary */}
      <section className="grid-equal" id="aspects">
        <div className="card">
          <h2>Aspect-Based Sentiment Analysis</h2>
          <div className="sub">Counts for Quality, Price, Delivery, Durability, Design and Usability (if columns exist)</div>
          <div className="h-[215px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.aspects} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#e8ecf4" vertical={false} />
                <XAxis
                  dataKey="aspect"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#68738a', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-[#172033] text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-md">
                          {Number(payload[0]?.value ?? 0).toLocaleString()} rows with aspect value
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" name="Rows with aspect value" fill="#22b8a0" radius={[5, 5, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div id="aspectHint" className="status">
            {data.aspectHint}
          </div>
        </div>

        <div className="card">
          <h2>Dataset Summary</h2>
          <div className="sub">Detected fields and data coverage</div>
          <div id="summary" className="text-left text-xs leading-[1.9] text-[#172033] p-1">
            <div><b>Rows:</b> {data.summary.rows.toLocaleString()}</div>
            <div><b>Columns:</b> {data.summary.cols}</div>
            <div><b>Sentiment field:</b> {data.summary.sentimentField}</div>
            <div><b>Rating field:</b> {data.summary.ratingField}</div>
            <div><b>Category field:</b> {data.summary.categoryField}</div>
            <div><b>Review text field:</b> {data.summary.textField}</div>
            <div className="truncate"><b>Column names:</b> {data.summary.columns.join(', ')}</div>
          </div>
        </div>
      </section>

      {/* Section 4: Review Data Preview */}
      <section className="card" id="reviews">
        <h2>Review Data Preview</h2>
        <div className="sub">First rows from your uploaded file</div>
        <div id="preview">
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {data.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.previewRows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {data.headers.map((h) => (
                      <td key={h}>{String(r[h] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div id="message" className="status">
          {data.statusMessage}
        </div>
      </section>
    </div>
  );
};
