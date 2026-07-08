/** Splits an array into fixed-size chunks, preserving order. */
export function chunkArray<T>(items: T[], size: number): T[][] {
  if (size <= 0) throw new Error("Batch size must be greater than 0");
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/** Simple sleep helper, used between retries. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
