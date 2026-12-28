"use client";

import TasteFields from "@/components/taste/TasteFields";
import shop from "@/components/ui/Shop.module.css";
import { updateTaste } from "@/lib/actions/member";
import type { Taste } from "@/lib/taste";
import { useActionState } from "react";

export default function TasteForm({ taste }: { taste: Taste }) {
  const [result, action, pending] = useActionState(updateTaste, null);

  return (
    <form action={action} className={shop.form}>
      <TasteFields taste={taste} />
      <div>
        <button type="submit" disabled={pending} className={shop.primary}>
          {pending ? "저장하는 중" : "취향 저장"}
        </button>
      </div>
      {result && (
        <p role={result.ok ? "status" : "alert"} className={result.ok ? shop.guide : shop.error}>
          {result.message}
        </p>
      )}
    </form>
  );
}
