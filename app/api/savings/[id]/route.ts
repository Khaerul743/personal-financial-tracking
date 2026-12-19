import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { parseJakartaDateInput } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    name?: string;
    targetAmount?: number;
    deadline?: string | null;
    isCompleted?: boolean;
  };

  const targetAmount =
    body.targetAmount !== undefined
      ? Math.round(Number(body.targetAmount))
      : undefined;
  if (
    targetAmount !== undefined &&
    (!Number.isFinite(targetAmount) || targetAmount <= 0)
  ) {
    return NextResponse.json(
      { error: "Target nominal harus lebih dari 0." },
      { status: 400 },
    );
  }

  const goal = await prisma.savingGoal.update({
    where: { id },
    data: {
      ...(body.name?.trim() ? { name: body.name.trim() } : {}),
      ...(targetAmount !== undefined ? { targetAmount } : {}),
      ...(body.deadline !== undefined
        ? { deadline: body.deadline ? parseJakartaDateInput(body.deadline) : null }
        : {}),
      ...(body.isCompleted !== undefined ? { isCompleted: body.isCompleted } : {}),
    },
    include: { allocations: true },
  });

  return NextResponse.json({ goal });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.savingGoal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

