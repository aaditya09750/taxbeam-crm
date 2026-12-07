export function exportRowsToCsv<T extends Record<string, string | number | boolean | null | undefined>>(
  filename: string,
  rows: T[],
): void {
  if (typeof window === "undefined" || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((key) => {
          const raw = row[key] ?? "";
          const escaped = String(raw).replaceAll('"', '""');
          return `"${escaped}"`;
        })
        .join(","),
    ),
  ];
  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
