import React from 'react';

export type KpiTheme = 'indigo' | 'violet' | 'emerald' | 'amber';

interface KpiCardProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaPositive?: boolean;
  theme?: KpiTheme;
  icon?: React.ReactNode;
  sparkPoints?: string;
  sparkColor?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  delta = '12.4%',
  deltaPositive = true,
  theme = 'indigo',
  icon,
  sparkPoints = '0,26 12,22 24,23 36,16 48,18 60,10 72,7',
  sparkColor = '#10b981',
}) => {
  const icoClass = {
    indigo: 'ico-indigo',
    violet: 'ico-violet',
    emerald: 'ico-emerald',
    amber: 'ico-amber',
  }[theme];

  return (
    <div className="kpi">
      <div className="kpi-top">
        <div className={`kpi-ico ${icoClass}`}>
          {icon}
        </div>
      </div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        <span className={`delta ${deltaPositive ? 'up' : 'down'}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            {deltaPositive ? (
              <path d="M18 15l-6-6-6 6" />
            ) : (
              <path d="M6 9l6 6 6-6" />
            )}
          </svg>
          {delta}
        </span>
        <svg className="spark" viewBox="0 0 76 32" preserveAspectRatio="none">
          <polyline points={sparkPoints} stroke={sparkColor} />
        </svg>
      </div>
    </div>
  );
};
