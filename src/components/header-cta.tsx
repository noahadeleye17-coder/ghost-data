"use client";

import { usePathname } from "next/navigation";

/** Hides the navbar's Connect Gmail button on the scan page, where you're already connected. */
export function HeaderCta({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/scan")) return null;
  return <>{children}</>;
}
