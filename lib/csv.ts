/**
 * CSV untuk Excel/Google Sheets Indonesia: pemisah titik koma, BOM UTF-8, CRLF.
 * Teks yang diawali = + - @ diberi petik supaya tidak dijalankan sebagai rumus.
 */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    if (typeof value === "number") return String(value);
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\uFEFF${rows.map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;
}
