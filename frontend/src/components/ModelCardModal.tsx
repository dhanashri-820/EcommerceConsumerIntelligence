import React from 'react';
import { exportToJson } from '../lib/export';
import {
  X,
  FileCode2,
  Cpu,
  Layers,
  AlertTriangle,
  Download,
  GraduationCap,
  BarChart3,
  BookOpen,
} from 'lucide-react';

interface ModelCardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModelCardModal: React.FC<ModelCardModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const handleExportJson = () => {
    const cardData = {
      model_name: "DistilBERT E-Commerce Sentiment Classifier",
      version: "2.0.0",
      architecture: {
        base_model: "distilbert-base-uncased",
        layers: 6,
        hidden_dimensions: 768,
        attention_heads: 12,
        parameter_count: "66,362,883 (approx 66M)",
        compression_ratio: "40% smaller than BERT-base, 60% faster inference"
      },
      training_specification: {
        dataset: "Amazon Customer Reviews (Home & Kitchen Balanced)",
        class_balance: "5,000 Negative (1-2★) / 5,000 Neutral (3★) / 5,000 Positive (4-5★)",
        split: "80% Train (12,000) / 20% Test (3,000)",
        epochs: 3,
        batch_size: 16,
        learning_rate: "2e-5 (AdamW)",
        weight_decay: 0.01,
        max_seq_length: 128
      },
      evaluation_metrics: {
        accuracy: 74.03,
        macro_f1: 74.11,
        macro_precision: 74.23,
        macro_recall: 74.03,
        per_class_f1: {
          positive: 85.16,
          negative: 72.52,
          neutral: 64.65
        },
        vs_logistic_regression: "+4.13% Accuracy / +4.03% Macro F1",
        vs_linear_svm: "+6.56% Accuracy / +6.57% Macro F1"
      },
      academic_context: {
        author: "Dhanashri Shinde",
        project: "Third-Year B.Tech Computer Engineering (Data Science)",
        mitigation_strategy: "Mitigates Amazon majority-class positive review skew via stratified balanced sampling."
      }
    };
    exportToJson("DistilBERT_Model_Card.json", cardData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div 
        className="fixed inset-0" 
        onClick={onClose} 
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col p-0 rounded-2xl border border-slate-200/90 shadow-2xl bg-white overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 sm:py-5 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-indigo-50/70 via-white to-transparent">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-none">
                  Academic Model Card
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  DistilBERT
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate">
                Mitchell et al. (2019) Model Reporting Standard for Machine Learning
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-3">
            <button
              onClick={handleExportJson}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
              title="Download Model Card JSON"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="px-5 sm:px-7 py-6 overflow-y-auto space-y-6 text-slate-600 text-xs leading-relaxed">
          {/* Quick Metrics Bar - Clean, spacious flex-wrap grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Architecture
              </div>
              <div className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                DistilBERT-base
              </div>
              <div className="text-[11px] font-medium text-indigo-600 mt-1">
                66M Parameters
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Test Accuracy
              </div>
              <div className="text-sm sm:text-base font-bold text-emerald-600 mt-1.5">
                74.03%
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">
                +4.13% vs LogReg
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Macro F1
              </div>
              <div className="text-sm sm:text-base font-bold text-indigo-600 mt-1.5">
                74.11%
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-1">
                Positive F1: 85.16%
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Training Balance
              </div>
              <div className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                15,000 Reviews
              </div>
              <div className="text-[11px] font-medium text-amber-600 mt-1">
                1:1:1 Stratified
              </div>
            </div>
          </div>

          {/* Section 1: Model Details */}
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
              <Cpu className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>1. Model Architecture & Compression</span>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              <strong className="text-slate-900 font-semibold">DistilBERT</strong> (Sanh et al., NeurIPS 2019) is a distilled version of BERT-base trained via knowledge distillation during pre-training. It retains <strong className="text-slate-900 font-semibold">97% of BERT’s natural language understanding</strong> capabilities while operating with <strong className="text-slate-900 font-semibold">40% fewer parameters</strong> (66M vs. 110M) and running <strong className="text-slate-900 font-semibold">60% faster</strong> on CPU and edge inference.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
                <span className="text-slate-500">Transformer Layers:</span>
                <span className="font-bold text-slate-800">6</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
                <span className="text-slate-500">Hidden Size:</span>
                <span className="font-bold text-slate-800">768</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100">
                <span className="text-slate-500">Attention Heads:</span>
                <span className="font-bold text-slate-800">12</span>
              </div>
            </div>
          </div>

          {/* Section 2: Dataset & Bias Mitigation */}
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
              <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>2. Dataset Specifications & Class Bias Mitigation</span>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Raw Amazon e-commerce reviews inherently suffer from extreme majority-class bias (~70% 5-star ratings). A model trained on raw distributions achieves high nominal accuracy simply by predicting positive, rendering it blind to product defects.
            </p>
            <p className="text-slate-600 text-xs leading-relaxed">
              To eliminate this bias, stratified downsampling created a strictly balanced dataset of <strong className="text-slate-900 font-semibold">15,000 reviews</strong>:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200/60 flex items-center justify-between">
                <span className="text-rose-800 font-medium">Negative (1★ & 2★)</span>
                <span className="font-bold text-rose-900 font-mono">5,000</span>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/60 flex items-center justify-between">
                <span className="text-amber-800 font-medium">Neutral (3★)</span>
                <span className="font-bold text-amber-900 font-mono">5,000</span>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/60 flex items-center justify-between">
                <span className="text-emerald-800 font-medium">Positive (4★ & 5★)</span>
                <span className="font-bold text-emerald-900 font-mono">5,000</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              Data split: 80% train (12,000 reviews) and 20% test (3,000 reviews; 1,000 per class held out).
            </p>
          </div>

          {/* Section 3: Training Hyperparameters */}
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
              <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>3. Fine-Tuning Hyperparameters</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Optimizer</div>
                <div className="font-bold text-slate-800 mt-0.5">AdamW</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Learning Rate</div>
                <div className="font-bold text-slate-800 mt-0.5">2e-5</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Batch Size</div>
                <div className="font-bold text-slate-800 mt-0.5">16</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Max Seq Length</div>
                <div className="font-bold text-slate-800 mt-0.5">128 tokens</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Epochs</div>
                <div className="font-bold text-slate-800 mt-0.5">3</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Weight Decay</div>
                <div className="font-bold text-slate-800 mt-0.5">0.01</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Warmup Ratio</div>
                <div className="font-bold text-slate-800 mt-0.5">0.1 (Linear)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Loss Function</div>
                <div className="font-bold text-slate-800 mt-0.5">Cross-Entropy</div>
              </div>
            </div>
          </div>

          {/* Section 4: Academic Findings & Neutral Challenge */}
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
              <BarChart3 className="w-4 h-4 text-amber-500 shrink-0" />
              <span>4. Academic Findings & The Neutral Ambiguity Phenomenon</span>
            </div>
            <div className="space-y-2 text-slate-600 text-xs leading-relaxed">
              <p>
                <strong className="text-slate-900 font-semibold">1. Superiority on Negations & Sarcasm:</strong> DistilBERT captures long-range clause dependencies (e.g., <em>"not bad at all"</em>, <em>"great if you like broken glass"</em>) where n-gram TF-IDF Bag-of-Words fails due to isolated word frequency counts.
              </p>
              <p>
                <strong className="text-slate-900 font-semibold">2. The Neutral Ambiguity Challenge:</strong> Across all tested models, 3-star neutral reviews exhibited lower F1 scores (DistilBERT: 64.65%, LogReg: 62.45%, SVM: 58.22%). Customer 3-star reviews frequently combine equal parts praise and complaint (e.g. <em>"Great design but stopped working after a week"</em>), creating semantic tension that mirrors human annotator ambiguity.
              </p>
            </div>
          </div>

          {/* Section 5: Ethical Considerations & Limitations */}
          <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>5. Limitations & Responsible AI Guidelines</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 text-xs">
              <li><strong className="text-slate-900 font-semibold">Domain Adaptation:</strong> Fine-tuned primarily on Home & Kitchen e-commerce text. Highly technical or medical hardware reviews may require target-domain vocabulary adaptation.</li>
              <li><strong className="text-slate-900 font-semibold">Length Truncation:</strong> Inputs exceeding 128 tokens are truncated; long reviews may have late-paragraph sentiments masked.</li>
              <li><strong className="text-slate-900 font-semibold">Non-Generative:</strong> Classification only; the model does not generate synthetic responses, mitigating hallucination risks.</li>
            </ul>
          </div>

          {/* Academic Footer */}
          <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-100 flex items-center justify-between flex-wrap gap-2 text-xs shadow-xs">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-semibold text-indigo-950">
                Third-Year B.Tech Computer Engineering (Data Science) Project
              </span>
            </div>
            <span className="font-semibold text-indigo-700">
              Dhanashri Shinde
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
