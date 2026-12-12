import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface TealKpiCardProps {
  index: number;
  icon: LucideIcon;
  title: string;
  value: string;
  description: string;
  onClick?: () => void;
}

export const TealKpiCard: React.FC<TealKpiCardProps> = ({
  index,
  icon: Icon,
  title,
  value,
  description,
  onClick,
}) => {
  const isAccent = index % 2 === 1;
  const barColor = isAccent ? '#00A887' : '#0A3641';
  const iconColor = isAccent ? '#00A887' : '#0A3641';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`bento-card relative overflow-hidden p-5 flex flex-col justify-between transition-transform duration-150 print-break-avoid ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div
        className="absolute top-0 left-0 right-0 h-[3px]"
        style={{ backgroundColor: barColor }}
      />

      <div className="flex items-center justify-between mb-2">
        <div
          className="w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'rgba(10, 54, 65, 0.08)', color: iconColor }}
        >
          <Icon className="w-[18px] h-[18px]" />
        </div>
        <span className="text-[11px] font-mono font-semibold text-[#64748B]">
          KPI_{String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
          {title}
        </h3>
        <div className="my-1 text-3xl font-bold font-mono tabular-nums tracking-tight text-[#0E1726]">
          {value}
        </div>
        <p className="text-xs leading-snug text-[#64748B]">
          {description}
        </p>
      </div>
    </div>
  );
};
