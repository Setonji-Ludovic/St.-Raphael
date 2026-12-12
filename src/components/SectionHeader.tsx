import React from 'react';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  rightSlot,
}) => {
  return (
    <div className="bento-card px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div
          className="text-[11px] font-mono font-bold tracking-[0.15em] uppercase mb-0.5"
          style={{ color: '#00A887' }}
        >
          {eyebrow}
        </div>
        <h2
          className="text-xl font-extrabold tracking-tight"
          style={{ color: '#0E1726' }}
        >
          {title}
        </h2>
        <p
          className="mt-0.5 text-xs italic"
          style={{ color: '#64748B' }}
        >
          {subtitle}
        </p>
      </div>
      {rightSlot && <div className="no-print shrink-0">{rightSlot}</div>}
    </div>
  );
};
