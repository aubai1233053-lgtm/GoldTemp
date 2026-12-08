"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { getAdminDictionary } from "@/i18n/admin";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const params = useParams<{ locale: string }>();
  const a = getAdminDictionary(params.locale === "en" ? "en" : "ar");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-6">
      <div className="admin-card max-w-md p-8 text-center">
        <p className="text-ivory">{a.common.error}</p>
        <button type="button" onClick={() => retry()} className="admin-btn admin-btn-primary mt-6">
          {a.common.retry}
        </button>
      </div>
    </div>
  );
}
