const STORAGE_KEY = 'pixeltrader.researchRuns';

export function clearResearchRuns(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable in privacy mode.
  }
}
