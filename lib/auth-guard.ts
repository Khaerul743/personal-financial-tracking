import { io } from "next/cache";
import { redirect } from "next/navigation";
import { isAuthenticated } from "./auth";
import { ensureSeeded } from "./seed";

export async function requireAuth(): Promise<void> {
  await io();
  await ensureSeeded();
  const ok = await isAuthenticated();
  if (!ok) {
    redirect("/lock");
  }
}

