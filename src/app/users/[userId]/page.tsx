import Link from "next/link";
import UserTimeline from "@/components/users/user-timeline";

interface Props {
  params: Promise<{ userId: string }>;
}

export default async function UserProfilePage({
  params,
}: Props): Promise<React.ReactElement> {
  const { userId } = await params;
  const displayId = decodeURIComponent(userId);

  return (
    <div className="p-8 max-w-3xl">
      {/* Back link */}
      <div className="mb-6">
        <Link
          href="/users"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
        >
          ← Back to Users
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono break-all">
          {displayId}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Identity cluster, metadata, and full event timeline.
        </p>
      </div>

      <UserTimeline userId={displayId} />
    </div>
  );
}
