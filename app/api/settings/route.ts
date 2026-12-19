import { NextResponse } from "next/server";
import { hashPin, isAuthenticated, verifyPin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { cycleStartDay: true, currency: true },
  });

  return NextResponse.json({
    cycleStartDay: settings?.cycleStartDay ?? 1,
    currency: settings?.currency ?? "IDR",
  });
}

export async function PATCH(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    cycleStartDay?: number;
    currentPin?: string;
    newPin?: string;
  };

  if (body.cycleStartDay !== undefined) {
    const day = Math.trunc(Number(body.cycleStartDay));
    if (!Number.isFinite(day) || day < 1 || day > 28) {
      return NextResponse.json(
        { error: "Tanggal mulai siklus harus antara 1 sampai 28." },
        { status: 400 },
      );
    }

    await prisma.appSettings.update({
      where: { id: 1 },
      data: { cycleStartDay: day },
    });
  }

  if (body.newPin !== undefined) {
    const newPin = body.newPin.trim();
    if (!/^\d{4,8}$/.test(newPin)) {
      return NextResponse.json(
        { error: "PIN baru harus berupa 4–8 digit angka." },
        { status: 400 },
      );
    }

    const settings = await prisma.appSettings.findUnique({
      where: { id: 1 },
      select: { pinHash: true },
    });

    if (settings?.pinHash) {
      if (!body.currentPin || !verifyPin(body.currentPin, settings.pinHash)) {
        return NextResponse.json({ error: "PIN saat ini salah." }, { status: 400 });
      }
    }

    await prisma.appSettings.update({
      where: { id: 1 },
      data: { pinHash: hashPin(newPin) },
    });
  }

  return NextResponse.json({ ok: true });
}

