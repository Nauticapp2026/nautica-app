import { cn } from '@/lib/utils';

type EmptyStateProps = {
  icon: React.ReactNode;
  text: string;
  description?: string;
  className?: string;
};

export function EmptyState({ icon, text, description, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'text-ink-muted/60 flex flex-col items-center justify-center gap-3 py-12 text-center',
        className,
      )}
    >
      <div className="bg-foam flex h-14 w-14 items-center justify-center rounded-full">{icon}</div>
      <p className="text-sm">{text}</p>
      {description && <p className="text-ink-muted/60 -mt-1 max-w-xs text-xs">{description}</p>}
    </div>
  );
}
