import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { PinLockClient } from "@/components/PinLockClient";

async function LockGate() {
  await io();
  await ensureSeeded();
  if (await isAuthenticated()) {
    redirect("/");
  }

  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { pinHash: true },
  });

  return <PinLockClient hasPin={Boolean(settings?.pinHash)} />;
}

export default function LockPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat...
        </div>
      }
    >
      <LockGate />
    </Suspense>
  );
}

