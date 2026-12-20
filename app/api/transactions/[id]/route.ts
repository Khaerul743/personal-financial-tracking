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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    type?: TransactionType;
    amount?: number;
    date?: string;
    description?: string | null;
    categoryId?: string | null;
    itemId?: string | null;
    placeId?: string | null;
    placeName?: string | null;
    paymentMethodId?: string | null;
  };

  const amount =
    body.amount !== undefined ? Math.round(Number(body.amount)) : undefined;
  if (amount !== undefined && (!Number.isFinite(amount) || amount <= 0)) {
    return NextResponse.json({ error: "Nominal harus lebih dari 0." }, { status: 400 });
  }

  const resolvedPlaceId =
    body.placeId !== undefined || body.placeName !== undefined
      ? await resolvePlaceId(body.placeId, body.placeName)
      : undefined;

  const transaction = await prisma.transaction.update({
    where: { id },
    data: {
      ...(body.type ? { type: body.type } : {}),
      ...(amount !== undefined ? { amount } : {}),
      ...(body.date ? { date: parseJakartaDateInput(body.date) } : {}),
      ...(body.description !== undefined
        ? { description: body.description?.trim() || null }
        : {}),
      ...(body.categoryId !== undefined ? { categoryId: body.categoryId || null } : {}),
      ...(body.itemId !== undefined ? { itemId: body.itemId || null } : {}),
      ...(resolvedPlaceId !== undefined ? { placeId: resolvedPlaceId } : {}),
      ...(body.paymentMethodId !== undefined
        ? { paymentMethodId: body.paymentMethodId || null }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
      item: { select: { id: true, name: true } },
      place: { select: { id: true, name: true } },
      paymentMethod: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ transaction });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.transaction.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}

