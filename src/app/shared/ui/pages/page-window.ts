export function pageWindow(rowCount: number, pageSize: number, requested: number) {
  const last = Math.max(0, Math.ceil(rowCount / pageSize) - 1);
  const index = Math.min(last, Math.max(0, requested));
  return { index, start: index * pageSize, end: (index + 1) * pageSize, hasNext: index < last };
}
