import React from 'react';
import { cn } from '../utils/cn';
import { CheckCircle2, XCircle, AlertCircle, Clock } from 'lucide-react';

type Status = 'success' | 'error' | 'warning' | 'pending';

interface StatusBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  status: Status;
  text: string;
}

export function StatusBadge({ status, text, className, ...props }: StatusBadgeProps) {
  const styles = {
    success: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    error: 'bg-red-500/10 text-red-500 border-red-500/20',
    warning: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    pending: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  };

  const Icon = {
    success: CheckCircle2,
    error: XCircle,
    warning: AlertCircle,
    pending: Clock,
  }[status];

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border',
        styles[status],
        className
      )}
      {...props}
    >
      <Icon className="w-3.5 h-3.5" />
      {text}
    </div>
  );
}
