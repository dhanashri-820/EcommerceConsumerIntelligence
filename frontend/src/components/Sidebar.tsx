import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Search,
  BarChart3,
  Layers,
  Cpu,
  FlaskConical,
  FileSpreadsheet,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/live-predict', label: 'Live Prediction', icon: Zap },
  { to: '/explorer', label: 'Review Explorer', icon: Search },
  { to: '/sentiment', label: 'Sentiment Analysis', icon: BarChart3 },
  { to: '/absa', label: 'Aspect Analysis', icon: Layers },
  { to: '/models', label: 'Model Comparison', icon: Cpu },
  { to: '/research', label: 'Research & Evaluation', icon: FlaskConical },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
}) => {
  return (
    <aside
      className={`${
        collapsed ? 'w-[76px]' : 'w-[252px]'
      } bg-white dark:bg-slate-900 border-r border-[#e8ecf4] dark:border-slate-800 py-5 px-3 flex flex-col shrink-0 sticky top-0 h-screen select-none z-30 transition-all duration-200`}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-2 pb-6">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <span className="inline-grid place-items-center bg-gradient-to-br from-[#5965df] to-[#8b5cf6] text-white rounded-xl w-9 h-9 shrink-0 shadow-sm">
            <Sparkles className="w-4 h-4" />
          </span>
          {!collapsed && (
            <div className="leading-tight min-w-0">
              <div className="text-[14px] font-extrabold text-[#172033] dark:text-white truncate">
                Ecommerce Consumer
              </div>
              <div className="text-[11px] font-semibold text-[#5965df] truncate">
                Intelligence
              </div>
            </div>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="text-[10px] text-[#9aa3b5] font-bold tracking-[1px] px-3 pb-2 uppercase">
          Analytics Platform
        </div>
      )}

      <nav className="flex flex-col gap-1 flex-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onCloseMobile}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-[#eef0ff] dark:bg-indigo-950/60 text-[#4d56c8] dark:text-indigo-300 font-bold'
                  : 'text-[#68738a] dark:text-slate-400 hover:bg-[#f5f6ff] dark:hover:bg-slate-800/70 hover:text-[#4d56c8] dark:hover:text-indigo-300 font-medium'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {!collapsed && (
        <div className="mt-4 bg-[#f5f6ff] dark:bg-slate-800/80 p-3 rounded-xl text-[11px] leading-relaxed text-[#6b7290] dark:text-slate-400 border border-[#e8ecf4] dark:border-slate-700">
          <b className="text-[#172033] dark:text-slate-200">45K Multi-Domain Corpus</b>
          <br />
          Home &amp; Kitchen • Appliances • Sports &amp; Outdoors
        </div>
      )}
    </aside>
  );
};
