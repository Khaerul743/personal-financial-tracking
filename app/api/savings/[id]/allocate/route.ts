import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { parseJakartaDateInput } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    amount?: number;
    direction?: "DEPOSIT" | "WITHDRAW";
    note?: string;
    date?: string;
  };

  const rawAmount = Math.round(Number(body.amount));
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return NextResponse.json(
      { error: "Nominal alokasi harus lebih dari 0." },
      { status: 400 },
    );
  }

  const signedAmount = body.direction === "WITHDRAW" ? -rawAmount : rawAmount;

  const agg = await prisma.savingAllocation.aggregate({
    where: { savingGoalId: id },
    _sum: { amount: true },
  });
  const currentSaved = agg._sum.amount ?? 0;

  if (currentSaved + signedAmount < 0) {
    return NextResponse.json(
      { error: "Nominal penarikan melebihi dana yang tersimpan di tujuan ini." },
      { status: 400 },
    );
  }

  const allocation = await prisma.savingAllocation.create({
    data: {
      savingGoalId: id,
      amount: signedAmount,
      note: body.note?.trim() || null,
      date: body.date ? parseJakartaDateInput(body.date) : new Date(),
    },
  });

  return NextResponse.json({ allocation }, { status: 201 });
}

