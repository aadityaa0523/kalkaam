// Dates are plain YYYY-MM-DD strings in India time. TODAY can be pinned for demos and tests.
export function today(): string {
  return process.env.TODAY ?? new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
