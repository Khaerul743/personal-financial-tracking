import { NextResponse } from "next/server";
import { AssetCategory } from "@prisma/client";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_CATEGORIES = new Set<string>(Object.values(AssetCategory));

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const assets = await prisma.asset.findMany({
    orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ assets });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    name?: string;
    category?: string;
  };

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json(
      { error: "Nama aset wajib diisi." },
      { status: 400 },
    );
  }

  const category = VALID_CATEGORIES.has(body.category ?? "")
    ? (body.category as AssetCategory)
    : AssetCategory.CASH_SAVING;

  const asset = await prisma.asset.create({
    data: { name, category },
  });

  return NextResponse.json({ asset }, { status: 201 });
}

