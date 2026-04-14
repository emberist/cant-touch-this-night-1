interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorBanner({
  message,
  onRetry,
}: ErrorBannerProps): React.ReactElement {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-400">
      <span className="flex-1">{message}</span>
      {onRetry !== undefined && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 text-sm underline underline-offset-2 hover:opacity-80 transition-opacity"
        >
          Retry
        </button>
      )}
    </div>
  );
}
