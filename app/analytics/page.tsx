import { Suspense } from "react";
import { AnalyticsClient } from "@/components/AnalyticsClient";
import { AppShell } from "@/components/AppShell";
import { getAnalyticsData } from "@/lib/analytics";
import { requireAuth } from "@/lib/auth-guard";

async function AnalyticsContent() {
  await requireAuth();
  const data = await getAnalyticsData();

  return (
    <AppShell>
      <AnalyticsClient data={data} />
    </AppShell>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat analitik...
        </div>
      }
    >
      <AnalyticsContent />
    </Suspense>
  );
}

