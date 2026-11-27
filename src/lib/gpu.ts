type Gpu = { requestAdapter(): Promise<{ features: Set<string> } | null> };

export async function hasFastGpu() {
  if (typeof navigator === 'undefined') return false;
  const gpu = (navigator as Navigator & { gpu?: Gpu }).gpu;
  const adapter = await gpu?.requestAdapter().catch(() => null);
  return adapter?.features.has('shader-f16') ?? false;
}
