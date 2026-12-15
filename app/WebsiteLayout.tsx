"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function WebsiteLayout({
  children,
  header,
  footer,
}: {
  children: ReactNode;
  header: ReactNode;
  footer: ReactNode;
}) {
  const pathname = usePathname();
  const isPortal = pathname === "/portal" || pathname?.startsWith("/portal/");

  if (isPortal) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      <main className="main-content">{children}</main>
      {footer}
    </>
  );
}
