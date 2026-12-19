"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export function TrackedAdLink({
  campaignId,
  href,
  className,
  children,
}: {
  campaignId: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const trackedRef = useRef(false);

  useEffect(() => {
    if (trackedRef.current) return;
    trackedRef.current = true;
    fetch("/api/ads/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId, event: "impression" }),
    }).catch(() => {});
  }, [campaignId]);

  function handleClick() {
    fetch("/api/ads/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId, event: "click" }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
