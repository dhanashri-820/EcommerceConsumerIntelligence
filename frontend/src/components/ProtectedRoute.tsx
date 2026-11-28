import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { Layers } from 'lucide-react';

export const ProtectedRoute: React.FC = () => {
  const { user, isInitialized, isLoading } = useAuth();

  if (!isInitialized && isLoading) {
    return (
      <div
        className="h-screen w-screen flex flex-col items-center justify-center relative overflow-hidden"
        style={{
          background:
            'radial-gradient(1200px 600px at 0% -10%, #eef1ff 0%, transparent 60%), radial-gradient(1000px 500px at 100% 0%, #eafbf6 0%, transparent 50%), linear-gradient(180deg, #f7f8fc, #eef1f8)',
        }}
      >
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-[0_8px_24px_-8px_rgba(99,102,241,0.55)] animate-pulse"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
        >
          <Layers className="w-7 h-7 text-white" />
        </div>
        <div className="text-xs font-semibold tracking-wider text-slate-800 uppercase mb-1">
          Authenticating Session
        </div>
        <div className="text-xs text-slate-500">
          Verifying credentials with server
        </div>
      </div>
    );
  }

  if (isInitialized && !user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
