import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  hashPin,
  isAuthenticated,
  setSessionCookie,
  verifyPin,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { pinHash: true },
  });
  const authenticated = await isAuthenticated();

  return NextResponse.json({
    hasPin: Boolean(settings?.pinHash),
    authenticated,
  });
}

export async function POST(request: Request) {
  await ensureSeeded();
  const body = (await request.json()) as {
    action?: "setup" | "login" | "logout";
    pin?: string;
  };

  if (body.action === "logout") {
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }

  const pin = (body.pin ?? "").trim();
  if (!/^\d{4,8}$/.test(pin)) {
    return NextResponse.json(
      { error: "PIN harus berupa 4 sampai 8 digit angka." },
      { status: 400 },
    );
  }

  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { pinHash: true },
  });

  if (body.action === "setup") {
    if (settings?.pinHash) {
      return NextResponse.json(
        { error: "PIN sudah pernah dibuat. Silakan login." },
        { status: 409 },
      );
    }

    await prisma.appSettings.update({
      where: { id: 1 },
      data: { pinHash: hashPin(pin) },
    });
    await setSessionCookie();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "login") {
    if (!settings?.pinHash) {
      return NextResponse.json(
        { error: "PIN belum diatur." },
        { status: 400 },
      );
    }

    if (!verifyPin(pin, settings.pinHash)) {
      return NextResponse.json({ error: "PIN salah." }, { status: 401 });
    }

    await setSessionCookie();
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

