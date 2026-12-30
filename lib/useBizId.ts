"use client";

import { useSearchParams } from "next/navigation";

/** Read the ?biz= business id from the URL (shared convention for trader pages). */
export function useBizId(): string | null {
  const sp = useSearchParams();
  const biz = sp.get("biz");
  return biz && biz.trim().length > 0 ? biz : null;
}
