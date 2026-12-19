import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshots = await prisma.assetSnapshot.findMany({
    include: {
      items: {
        include: {
          asset: { select: { id: true, name: true, category: true } },
        },
      },
    },
    orderBy: { monthKey: "asc" },
  });

  return NextResponse.json({ snapshots });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    monthKey?: string;
    note?: string;
    items?: Array<{ assetId: string; value: number }>;
  };

  const monthKey = (body.monthKey ?? "").trim();
  if (!/^\d{4}-\d{2}$/.test(monthKey)) {
    return NextResponse.json(
      { error: "Format bulan tidak valid (YYYY-MM)." },
      { status: 400 },
    );
  }

  const cleanItems = (body.items ?? [])
    .map((item) => ({
      assetId: item.assetId,
      value: Math.max(0, Math.round(Number(item.value) || 0)),
    }))
    .filter((item) => Boolean(item.assetId));

  if (cleanItems.length === 0) {
    return NextResponse.json(
      { error: "Minimal satu aset harus diisi nilainya." },
      { status: 400 },
    );
  }

  const totalValue = cleanItems.reduce((sum, item) => sum + item.value, 0);

  const snapshot = await prisma.assetSnapshot.upsert({
    where: { monthKey },
    update: {
      totalValue,
      note: body.note?.trim() || null,
      recordedAt: new Date(),
      items: {
        deleteMany: {},
        create: cleanItems,
      },
    },
    create: {
      monthKey,
      totalValue,
      note: body.note?.trim() || null,
      items: {
        create: cleanItems,
      },
    },
    include: {
      items: {
        include: {
          asset: { select: { id: true, name: true, category: true } },
        },
      },
    },
  });

  return NextResponse.json({ snapshot }, { status: 201 });
}

