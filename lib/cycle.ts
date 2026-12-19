const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface CycleRange {
  start: Date;
  end: Date;
  label: string;
}

/**
 * Computes the active financial cycle [start, end) in UTC corresponding to
 * Asia/Jakarta local dates based on `cycleStartDay` (1..28).
 */
export function getCycleRange(
  cycleStartDay: number,
  referenceDate: Date = new Date(),
  offsetMonths = 0,
): CycleRange {
  const clampedDay = Math.min(Math.max(Math.trunc(cycleStartDay) || 1, 1), 28);

  const localNow = new Date(referenceDate.getTime() + JAKARTA_OFFSET_MS);
  const year = localNow.getUTCFullYear();
  let month = localNow.getUTCMonth();
  const day = localNow.getUTCDate();

  if (day < clampedDay) {
    month -= 1;
  }
  month += offsetMonths;

  const startLocal = new Date(Date.UTC(year, month, clampedDay, 0, 0, 0, 0));
  const endLocal = new Date(Date.UTC(year, month + 1, clampedDay, 0, 0, 0, 0));

  const start = new Date(startLocal.getTime() - JAKARTA_OFFSET_MS);
  const end = new Date(endLocal.getTime() - JAKARTA_OFFSET_MS);

  const displayEndLocal = new Date(endLocal.getTime() - 1);
  const fmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const label = `${fmt.format(startLocal)} – ${fmt.format(displayEndLocal)}`;

  return { start, end, label };
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function toJakartaDateInputValue(date: Date = new Date()): string {
  const local = new Date(date.getTime() + JAKARTA_OFFSET_MS);
  const yyyy = local.getUTCFullYear();
  const mm = String(local.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(local.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function parseJakartaDateInput(dateStr: string): Date {
  // Store noon Jakarta time so date never shifts across day boundaries
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(Date.UTC(y, m - 1, d, 5, 0, 0, 0));
}
