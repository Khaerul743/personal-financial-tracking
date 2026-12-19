import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as { name?: string; color?: string };
  const name = body.name?.trim();

  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(name ? { name } : {}),
      ...(body.color ? { color: body.color } : {}),
    },
  });

  return NextResponse.json({ category });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

