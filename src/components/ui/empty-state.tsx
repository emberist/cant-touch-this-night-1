interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{title}</p>
      {description !== undefined && (
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          {description}
        </p>
      )}
      {action !== undefined && <div className="mt-2">{action}</div>}
    </div>
  );
}
