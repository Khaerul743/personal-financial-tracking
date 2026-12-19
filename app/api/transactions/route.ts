import { NextResponse } from "next/server";
import { TransactionType } from "@prisma/client";
import { isAuthenticated } from "@/lib/auth";
import { parseJakartaDateInput } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

async function resolvePlaceId(placeId?: string | null, placeName?: string | null) {
  if (placeId) return placeId;
  const trimmed = placeName?.trim();
  if (!trimmed) return null;

  const existing = await prisma.place.findFirst({
    where: { name: { equals: trimmed, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await prisma.place.create({
    data: { name: trimmed },
    select: { id: true },
  });
  return created.id;
}

export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") as TransactionType | null;
  const categoryId = searchParams.get("categoryId");
  const paymentMethodId = searchParams.get("paymentMethodId");
  const placeId = searchParams.get("placeId");
  const q = searchParams.get("q")?.trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (type === "INCOME" || type === "EXPENSE") {
    where.type = type;
  }
  if (categoryId) where.categoryId = categoryId;
  if (paymentMethodId) where.paymentMethodId = paymentMethodId;
  if (placeId) where.placeId = placeId;
  if (from || to) {
    where.date = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lt: new Date(to) } : {}),
    };
  }
  if (q) {
    where.OR = [
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { item: { name: { contains: q, mode: "insensitive" } } },
      { place: { name: { contains: q, mode: "insensitive" } } },
      { paymentMethod: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      category: { select: { id: true, name: true, color: true } },
      item: { select: { id: true, name: true } },
      place: { select: { id: true, name: true } },
      paymentMethod: { select: { id: true, name: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  return NextResponse.json({ transactions });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    type?: TransactionType;
    amount?: number;
    date?: string;
    description?: string;
    categoryId?: string | null;
    itemId?: string | null;
    placeId?: string | null;
    placeName?: string | null;
    paymentMethodId?: string | null;
  };

  if (body.type !== "INCOME" && body.type !== "EXPENSE") {
    return NextResponse.json({ error: "Tipe transaksi tidak valid." }, { status: 400 });
  }

  const amount = Math.round(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Nominal harus lebih dari 0." }, { status: 400 });
  }

  const date = body.date ? parseJakartaDateInput(body.date) : new Date();
  const resolvedPlaceId = await resolvePlaceId(body.placeId, body.placeName);

  const transaction = await prisma.transaction.create({
    data: {
      type: body.type,
      amount,
      date,
      description: body.description?.trim() || null,
      categoryId: body.categoryId || null,
      itemId: body.itemId || null,
      placeId: resolvedPlaceId,
      paymentMethodId: body.paymentMethodId || null,
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
      item: { select: { id: true, name: true } },
      place: { select: { id: true, name: true } },
      paymentMethod: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ transaction }, { status: 201 });
}

