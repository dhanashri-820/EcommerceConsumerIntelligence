import React from 'react';
import { NavLink } from 'react-router-dom';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  return (
    <aside className="w-[235px] bg-white border-r border-[#e8ecf4] p-[24px_16px] flex flex-col shrink-0 sticky top-0 h-screen select-none z-30">
      {/* Brand */}
      <div className="text-[18px] font-extrabold p-[4px_8px_30px] flex items-center text-[#172033]">
        <span className="inline-grid place-items-center bg-gradient-to-br from-[#5965df] to-[#8b5cf6] text-white rounded-[10px] w-[35px] h-[35px] mr-[8px] text-[16px] shadow-sm">
          ✦
        </span>
        EcomIntel
      </div>

      <div className="text-[10px] text-[#9aa3b5] font-bold tracking-[1px] p-[12px] uppercase">
        PROJECT WORKSPACE
      </div>

      <nav className="flex flex-col gap-[3px]">
        <NavLink
          to="/"
          end
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] transition-colors ${
              isActive
                ? 'bg-[#eef0ff] text-[#4d56c8] font-bold'
                : 'text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8]'
            }`
          }
        >
          ▦ &nbsp; Executive Overview
        </NavLink>
        <NavLink
          to="/models"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] transition-colors ${
              isActive
                ? 'bg-[#eef0ff] text-[#4d56c8] font-bold'
                : 'text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8]'
            }`
          }
        >
          ◉ &nbsp; Sentiment Analysis
        </NavLink>
        <a
          href="/#domains"
          onClick={onCloseMobile}
          className="block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8] transition-colors"
        >
          ▤ &nbsp; Domain Comparison
        </a>
        <NavLink
          to="/absa"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] transition-colors ${
              isActive
                ? 'bg-[#eef0ff] text-[#4d56c8] font-bold'
                : 'text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8]'
            }`
          }
        >
          ✧ &nbsp; Aspect Analysis
        </NavLink>
        <NavLink
          to="/live-predict"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] transition-colors ${
              isActive
                ? 'bg-[#eef0ff] text-[#4d56c8] font-bold'
                : 'text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8]'
            }`
          }
        >
          ⚡ &nbsp; Live Predict
        </NavLink>
        <NavLink
          to="/explorer"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `block p-[11px_12px] my-[3px] rounded-[9px] text-[13px] transition-colors ${
              isActive
                ? 'bg-[#eef0ff] text-[#4d56c8] font-bold'
                : 'text-[#68738a] hover:bg-[#eef0ff] hover:text-[#4d56c8]'
            }`
          }
        >
          ▣ &nbsp; Review Data
        </NavLink>
      </nav>

      {/* Note box at bottom */}
      <div className="mt-auto bg-[#f5f6ff] p-[13px] rounded-[12px] text-[11px] leading-[1.6] text-[#6b7290]">
        <b className="text-[#172033]">Ecommerce Consumer Intelligence</b>
        <br />
        Amazon customer review analytics across Home &amp; Kitchen, Appliances, and Sports &amp; Outdoors.
      </div>
    </aside>
  );
};
