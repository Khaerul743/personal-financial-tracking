import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const paymentMethods = await prisma.paymentMethod.findMany({
    include: { _count: { select: { transactions: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ paymentMethods });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { name?: string; type?: string };
  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Nama metode pembayaran wajib diisi." }, { status: 400 });
  }

  const paymentMethod = await prisma.paymentMethod.create({
    data: {
      name,
      type: body.type || "BANK",
      sortOrder: 99,
    },
    include: { _count: { select: { transactions: true } } },
  });

  return NextResponse.json({ paymentMethod }, { status: 201 });
}

