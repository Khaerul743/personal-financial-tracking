import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { SettingsClient } from "@/components/SettingsClient";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

async function SettingsContent() {
  await requireAuth();

  const [settings, paymentMethods] = await Promise.all([
    prisma.appSettings.findUnique({
      where: { id: 1 },
      select: { cycleStartDay: true },
    }),
    prisma.paymentMethod.findMany({
      include: { _count: { select: { transactions: true } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <AppShell>
      <SettingsClient
        initialCycleStartDay={settings?.cycleStartDay ?? 1}
        initialPaymentMethods={paymentMethods}
      />
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat pengaturan...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}

