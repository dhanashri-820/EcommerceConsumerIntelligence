import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { useTheme } from '../store/theme';
import { useToast } from '../store/toast';
import { apiClient } from '../lib/api';
import { User, Lock, Sun, Moon, LogOut } from 'lucide-react';

export const ProfileSettings: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.post('/api/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast(res.data?.message || 'Password updated.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to update password.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-extrabold text-[#172033] dark:text-white">
          Profile &amp; Settings
        </h1>
        <p className="text-xs text-[#68738a] dark:text-slate-400">
          Manage your account details, password security, and interface theme.
        </p>
      </div>

      {/* Account Information */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <User className="w-4 h-4 text-[#5965df]" />
          <span>Account Information</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
          <div>
            <div className="text-[#68738a] dark:text-slate-400">Full Name</div>
            <div className="font-semibold text-[#172033] dark:text-white mt-0.5">{user?.name || 'N/A'}</div>
          </div>
          <div>
            <div className="text-[#68738a] dark:text-slate-400">Email Address</div>
            <div className="font-semibold text-[#172033] dark:text-white mt-0.5">{user?.email || 'N/A'}</div>
          </div>
          <div>
            <div className="text-[#68738a] dark:text-slate-400">Account ID</div>
            <div className="font-mono font-semibold text-[#172033] dark:text-white mt-0.5">#{user?.id ?? '—'}</div>
          </div>
          <div>
            <div className="text-[#68738a] dark:text-slate-400">Authentication</div>
            <div className="font-semibold text-[#10a879] mt-0.5">JWT HttpOnly Session</div>
          </div>
        </div>
      </div>

      {/* Theme Preference */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm flex items-center justify-between">
        <div>
          <div className="text-sm font-bold">Theme Preference</div>
          <div className="text-xs text-[#68738a] dark:text-slate-400">Choose between Light (default) and Dark mode.</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              theme === 'light' ? 'bg-[#eef0ff] border-[#5965df] text-[#4d56c8]' : 'border-[#e8ecf4] dark:border-slate-700'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              theme === 'dark' ? 'bg-indigo-950 border-indigo-500 text-indigo-300' : 'border-[#e8ecf4] dark:border-slate-700'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Dark
          </button>
        </div>
      </div>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#e8ecf4] dark:border-slate-800 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <Lock className="w-4 h-4 text-[#5965df]" />
          <span>Change Password</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="px-3 py-2 rounded-xl text-xs bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700 outline-none focus:border-[#5965df]"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="px-3 py-2 rounded-xl text-xs bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700 outline-none focus:border-[#5965df]"
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="px-3 py-2 rounded-xl text-xs bg-[#f9fafb] dark:bg-slate-800 border border-[#e8ecf4] dark:border-slate-700 outline-none focus:border-[#5965df]"
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#5965df] text-white text-xs font-semibold hover:bg-[#4d56c8] disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </form>
    </div>
  );
};
