import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { useTheme } from '../store/theme';
import { Sun, Moon, LogOut, Settings, ChevronDown, Menu } from 'lucide-react';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Sentiment dashboard',
  '/live-predict': 'Live sentiment prediction',
  '/batch': 'Batch CSV analysis',
  '/sentiment': 'Review insights',
  '/absa': 'Aspect analysis',
  '/models': 'Model performance',
  '/research': 'Research & evaluation',
  '/reports': 'Reports & exports',
  '/settings': 'Profile & settings',
  '/insights': 'Consumer insights',
  '/predict': 'Live sentiment prediction',
};

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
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

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header
      className="sticky top-0 z-20 px-4 lg:px-8 py-3 flex items-center justify-between gap-4"
      style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--line)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-[8px]"
          style={{ border: '1px solid var(--line)', color: 'var(--muted)' }}
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="text-[13px] font-semibold truncate" style={{ color: 'var(--muted)' }}>
          Workspace / <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{pageTitle}</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          className="p-2 rounded-[8px]"
          style={{
            border: '1px solid var(--line)',
            background: 'var(--surface)',
            color: 'var(--muted)',
          }}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-[8px]"
            style={{
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              color: 'var(--ink)',
            }}
          >
            <div
              className="w-6 h-6 rounded-[6px] text-white text-xs font-bold grid place-items-center"
              style={{ background: 'var(--a)' }}
            >
              {(user?.name || 'U').charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-[13px] font-semibold max-w-[110px] truncate">
              {user?.name || 'Analyst'}
            </span>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--muted)' }} />
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-52 rounded-[10px] shadow-lg py-1.5 z-40"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line)',
              }}
            >
              <div className="px-3.5 py-2" style={{ borderBottom: '1px solid var(--line)' }}>
                <div className="text-xs font-bold truncate">{user?.name || 'User'}</div>
                <div className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                  {user?.email || ''}
                </div>
              </div>
              <Link
                to="/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium hover:opacity-80"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Profile &amp; settings</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold"
                style={{ color: 'var(--a3)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
