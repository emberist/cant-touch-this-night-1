"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Event Explorer", href: "/events" },
  { label: "Insights", href: "/insights" },
  { label: "Funnels", href: "/funnels" },
  { label: "Users", href: "/users" },
];

export function isActiveRoute(pathname: string, href: string): boolean {
  if (!pathname) return false;
  return pathname.startsWith(href);
}

export default function Sidebar(): React.ReactElement {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 flex flex-col bg-zinc-950 text-zinc-100 min-h-screen">
      <div className="px-5 py-5 border-b border-zinc-800">
        <span className="text-lg font-semibold tracking-tight">MiniPanel</span>
      </div>
      <nav className="flex-1 py-4">
        <ul className="flex flex-col gap-1 px-2">
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-zinc-700 text-white"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
