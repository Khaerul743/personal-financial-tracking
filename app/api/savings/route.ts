import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { parseJakartaDateInput } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const goals = await prisma.savingGoal.findMany({
    include: {
      allocations: {
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      },
    },
    orderBy: [{ isCompleted: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ goals });
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    name?: string;
    targetAmount?: number;
    deadline?: string | null;
    color?: string;
  };

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json(
      { error: "Nama tujuan tabungan wajib diisi." },
      { status: 400 },
    );
  }

  const targetAmount = Math.round(Number(body.targetAmount));
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    return NextResponse.json(
      { error: "Target nominal harus lebih dari 0." },
      { status: 400 },
    );
  }

  const goal = await prisma.savingGoal.create({
    data: {
      name,
      targetAmount,
      deadline: body.deadline ? parseJakartaDateInput(body.deadline) : null,
      color: body.color || "#10b981",
    },
    include: { allocations: true },
  });

  return NextResponse.json({ goal }, { status: 201 });
}

