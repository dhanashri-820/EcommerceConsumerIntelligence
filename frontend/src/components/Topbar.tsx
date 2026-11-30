import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { useTheme } from '../store/theme';
import {
  Search,
  Sun,
  Moon,
  LogOut,
  Settings,
  ChevronDown,
  Menu,
  ChevronRight,
} from 'lucide-react';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/live-predict': 'Live Prediction',
  '/explorer': 'Review Explorer',
  '/sentiment': 'Sentiment Analysis',
  '/absa': 'Aspect Analysis',
  '/models': 'Model Comparison',
  '/research': 'Research & Evaluation',
  '/reports': 'Reports',
  '/settings': 'Profile & Settings',
  '/insights': 'Consumer Insights',
  '/predict': 'Live Prediction',
};

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/explorer?q=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-[#e8ecf4] dark:border-slate-800 px-4 lg:px-7 py-3 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Breadcrumb & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#e8ecf4] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#68738a] dark:text-slate-400 font-medium">
            <span>Workspace</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#5965df] font-semibold truncate">{pageTitle}</span>
          </div>
          <h2 className="text-[16px] font-bold text-[#172033] dark:text-white truncate">
            {pageTitle}
          </h2>
        </div>
      </div>

      {/* Right: Search + Theme Toggle + User Profile Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reviews..."
            className="w-52 lg:w-64 pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-slate-400 outline-none focus:border-[#5965df]"
          />
        </form>

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          className="p-2 rounded-xl border border-[#e8ecf4] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border border-[#e8ecf4] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#5965df] to-[#8b5cf6] text-white text-xs font-bold grid place-items-center">
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-[#172033] dark:text-white max-w-[110px] truncate">
                {user?.name || 'Analyst'}
              </div>
              <div className="text-[10px] text-[#68738a] dark:text-slate-400 max-w-[110px] truncate">
                {user?.email || ''}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-700 shadow-lg py-1.5 z-40">
              <div className="px-3.5 py-2 border-b border-[#e8ecf4] dark:border-slate-800">
                <div className="text-xs font-bold text-[#172033] dark:text-white truncate">
                  {user?.name || 'User'}
                </div>
                <div className="text-[11px] text-[#68738a] dark:text-slate-400 truncate">
                  {user?.email || 'Authenticated Session'}
                </div>
              </div>
              <Link
                to="/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Profile &amp; Settings</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
