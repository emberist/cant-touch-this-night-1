"use client";

import UserSearch from "@/components/users/user-search";

export default function UsersPage(): React.ReactElement {
  return (
    <div className="p-8 max-w-3xl" data-testid="page-users">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Users
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Search for users by identity or device ID to view their profile and
          event history.
        </p>
      </div>

      <UserSearch />
    </div>
  );
}
