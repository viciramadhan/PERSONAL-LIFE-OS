import React from 'react';

interface LiforaLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const LiforaLogo: React.FC<LiforaLogoProps> = ({ size = 'md' }) => {
  const box =
    size === 'sm' ? 'w-7 h-7 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-8 h-8 rounded-lg';

  return (
    <span
      className={`${box} bg-slate-900 dark:bg-slate-950 border border-slate-800 dark:border-teal-500/30 inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]" fill="none">
        <circle cx="32" cy="32" r="22" stroke="#1E293B" strokeWidth="4" />
        <path
          d="M 32 10 A 22 22 0 1 1 12 41"
          stroke="#14B8A6"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 25 21 V 42 H 41"
          stroke="#F8FAFC"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="40.5" cy="24" r="3.2" fill="#2DD4BF" />
      </svg>
    </span>
  );
};
