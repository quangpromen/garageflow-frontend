import { cn } from '@/shared/utils/cn';

interface LicensePlateBadgeProps {
  plate: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'px-2 py-0.5 text-xs rounded',
  md: 'px-2.5 py-1 text-xs rounded-md',
  lg: 'px-3.5 py-1.5 text-base rounded-lg',
};

export function LicensePlateBadge({
  plate,
  size = 'md',
  className,
}: LicensePlateBadgeProps) {
  return (
    <span
      className={cn(
        'relative inline-flex items-center justify-center font-mono-tech font-bold uppercase tracking-wider',
        'bg-white text-[#0F141B] border-[1.5px] border-[#1E293B] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.9),0_1px_2px_rgba(15,20,27,0.08)]',
        'select-all whitespace-nowrap',
        SIZE_MAP[size],
        className,
      )}
    >
      <span
        className="mr-1.5 h-1 w-1 rounded-full bg-slate-400/80 shrink-0"
        aria-hidden="true"
      />
      <span>{plate}</span>
      <span
        className="ml-1.5 h-1 w-1 rounded-full bg-slate-400/80 shrink-0"
        aria-hidden="true"
      />
    </span>
  );
}
