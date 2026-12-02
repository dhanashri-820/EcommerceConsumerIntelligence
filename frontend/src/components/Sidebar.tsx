import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../store/theme';
import {
  LayoutDashboard,
  Zap,
  BarChart3,
  Cpu,
  UploadCloud,
  Settings,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/live-predict', label: 'Live prediction', icon: Zap },
  { to: '/batch', label: 'Batch analysis', icon: UploadCloud },
  { to: '/sentiment', label: 'Insights', icon: BarChart3 },
  { to: '/models', label: 'Model performance', icon: Cpu },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
}) => {
  const { toggleTheme } = useTheme();

  return (
    <aside
      className={`${
        collapsed ? 'w-[74px]' : 'w-[236px]'
      } py-[22px] px-[14px] flex flex-col shrink-0 sticky top-0 h-screen select-none z-30 transition-all duration-200`}
      style={{
        background: 'var(--surface)',
        borderRight: '1px solid var(--line)',
      }}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-2 pb-[18px]">
        <div className="flex items-center gap-[10px] min-w-0">
          <span
            className="w-[34px] h-[34px] rounded-[9px] grid place-items-center shrink-0"
            style={{ background: 'var(--a)' }}
          >
            <MessageSquare className="w-[18px] h-[18px] text-white" strokeWidth={2.4} />
          </span>
          {!collapsed && (
            <div className="leading-[1.15] font-extrabold text-[15px] min-w-0" style={{ color: 'var(--ink)' }}>
              Sentiment<br />Intelligence
              <small className="block font-medium text-[12px]" style={{ color: 'var(--muted)' }}>
                Ecommerce reviews
              </small>
            </div>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--muted)' }}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* 5 Focused Main Menu Items */}
      <nav className="flex flex-col gap-1 flex-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onCloseMobile}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-[10px] px-3 py-2.5 rounded-[8px] text-[14px] font-semibold transition-colors ${
                collapsed ? 'justify-center' : ''
              }`
            }
            style={({ isActive }) => ({
              background: isActive ? 'var(--soft)' : 'transparent',
              color: isActive ? 'var(--a)' : 'var(--muted)',
            })}
          >
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Compact footer: Switch theme + Settings gear */}
      <div className="mt-4 flex items-center gap-2">
        {!collapsed && (
          <button
            type="button"
            onClick={toggleTheme}
            className="flex-1 text-left rounded-[8px] px-3 py-2 text-[13px] font-semibold transition-colors"
            style={{
              border: '1px solid var(--line)',
              color: 'var(--muted)',
              background: 'transparent',
            }}
          >
            Switch theme
          </button>
        )}
        <NavLink
          to="/settings"
          onClick={onCloseMobile}
          title="Profile & settings"
          className="p-2 rounded-[8px] transition-colors shrink-0"
          style={({ isActive }) => ({
            border: '1px solid var(--line)',
            background: isActive ? 'var(--soft)' : 'transparent',
            color: isActive ? 'var(--a)' : 'var(--muted)',
          })}
        >
          <Settings className="w-4 h-4" />
        </NavLink>
      </div>
    </aside>
  );
};
