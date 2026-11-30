// Small helpers for array operations whose callbacks hit the database.
export async function filterAsync<T>(arr: T[], fn: (x: T) => Promise<unknown>): Promise<T[]> {
  const keep = await Promise.all(arr.map(async (x) => !!(await fn(x))));
  return arr.filter((_, i) => keep[i]);
}
export async function someAsync<T>(arr: T[], fn: (x: T) => Promise<unknown>): Promise<boolean> {
  for (const x of arr) if (await fn(x)) return true;
  return false;
}
