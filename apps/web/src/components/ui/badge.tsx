import { clsx } from 'clsx';

const statusColors: Record<string, string> = {
  OPEN: 'bg-blue-100 text-blue-800',
  IN_PROGRESS: 'bg-amber-100 text-amber-800',
  RESOLVED: 'bg-green-100 text-green-800',
  PENDING: 'bg-slate-100 text-slate-700',
  PROCESSING: 'bg-amber-100 text-amber-800',
  READY: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  ADMIN: 'bg-purple-100 text-purple-800',
  AGENT: 'bg-slate-100 text-slate-700',
};

export function Badge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
        statusColors[status] ?? 'bg-slate-100 text-slate-700',
      )}
    >
      {label ?? status.replace('_', ' ')}
    </span>
  );
}
