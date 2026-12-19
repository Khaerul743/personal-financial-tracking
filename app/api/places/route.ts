import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const places = await prisma.place.findMany({
    include: {
      _count: { select: { transactions: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ places });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { name?: string };
  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Nama tempat wajib diisi." }, { status: 400 });
  }

  const existing = await prisma.place.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    include: { _count: { select: { transactions: true } } },
  });

  if (existing) {
    return NextResponse.json({ place: existing });
  }

  const place = await prisma.place.create({
    data: { name },
    include: { _count: { select: { transactions: true } } },
  });

  return NextResponse.json({ place }, { status: 201 });
}

