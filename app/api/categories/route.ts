import { NextResponse } from "next/server";
import { TransactionType } from "@prisma/client";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const categories = await prisma.category.findMany({
    where: { type: TransactionType.EXPENSE },
    include: {
      items: { orderBy: { name: "asc" } },
      _count: { select: { transactions: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    name?: string;
    type?: TransactionType;
    color?: string;
  };

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Nama kategori wajib diisi." }, { status: 400 });
  }

  const type = body.type === "INCOME" ? TransactionType.INCOME : TransactionType.EXPENSE;
  const category = await prisma.category.create({
    data: {
      name,
      type,
      color: body.color || (type === "INCOME" ? "#10b981" : "#6366f1"),
    },
    include: {
      items: true,
      _count: { select: { transactions: true } },
    },
  });

  return NextResponse.json({ category }, { status: 201 });
}

