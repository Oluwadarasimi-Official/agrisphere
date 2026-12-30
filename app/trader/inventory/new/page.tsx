"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { ui, PageHeader, BizMissing } from "../../_ui";
import { ItemForm } from "../_form";

function NewItemInner() {
  const biz = useBizId();
  if (!biz) return <BizMissing />;
  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Trader" title="New Item" subtitle="Add a product to your inventory." />
      <Link href={`/trader/inventory?biz=${biz}`} className={`${ui.btnIcon} mb-4`}>
        ← Back to inventory
      </Link>
      <div className={ui.card}>
        <ItemForm biz={biz} />
      </div>
    </div>
  );
}

export default function NewItemPage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <NewItemInner />
    </Suspense>
  );
}
