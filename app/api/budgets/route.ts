import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [settings, categoryBudgets] = await Promise.all([
    prisma.appSettings.findUnique({
      where: { id: 1 },
      select: { monthlyBudgetLimit: true },
    }),
    prisma.categoryBudget.findMany({
      include: { category: { select: { id: true, name: true, color: true } } },
    }),
  ]);

  return NextResponse.json({
    monthlyBudgetLimit: settings?.monthlyBudgetLimit ?? null,
    categoryBudgets,
  });
}

export async function PUT(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    monthlyBudgetLimit?: number | null;
    categoryId?: string;
    limit?: number | null;
  };

  if (body.monthlyBudgetLimit !== undefined) {
    const val =
      body.monthlyBudgetLimit === null
        ? null
        : Math.round(Number(body.monthlyBudgetLimit));
    if (val !== null && (!Number.isFinite(val) || val <= 0)) {
      return NextResponse.json(
        { error: "Anggaran bulanan harus lebih dari 0." },
        { status: 400 },
      );
    }

    await prisma.appSettings.update({
      where: { id: 1 },
      data: { monthlyBudgetLimit: val },
    });
  }

  if (body.categoryId) {
    const limit =
      body.limit === null || body.limit === undefined
        ? 0
        : Math.round(Number(body.limit));

    if (!Number.isFinite(limit) || limit <= 0) {
      await prisma.categoryBudget.deleteMany({
        where: { categoryId: body.categoryId },
      });
    } else {
      await prisma.categoryBudget.upsert({
        where: { categoryId: body.categoryId },
        update: { limit },
        create: { categoryId: body.categoryId, limit },
      });
    }
  }

  return NextResponse.json({ ok: true });
}

