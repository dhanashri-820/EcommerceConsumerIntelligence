import React from 'react';

export type GlowColor = 'cyan' | 'violet' | 'lime' | 'amber' | 'red' | 'pink' | 'none';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glow?: GlowColor;
  hoverGlow?: boolean;
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative rounded-[18px] bg-[rgba(255,255,255,0.72)] backdrop-blur-[16px] border border-[rgba(15,23,42,0.07)] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:shadow-[0_4px_16px_-4px_rgba(16,24,40,0.08),0_2px_6px_-2px_rgba(16,24,40,0.05)] hover:-translate-y-[1px] transition-all duration-200 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
