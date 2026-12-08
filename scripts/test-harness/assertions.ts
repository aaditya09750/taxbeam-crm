export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message} (expected=${String(expected)}, actual=${String(actual)})`);
  }
}

export interface StepRecord {
  name: string;
  passed: boolean;
  durationMs: number;
  error?: string;
}

export class VerificationSuite {
  private readonly records: StepRecord[] = [];

  async runStep(name: string, fn: () => Promise<void>): Promise<void> {
    const started = Date.now();
    try {
      await fn();
      const durationMs = Date.now() - started;
      this.records.push({ name, passed: true, durationMs });
      console.log(`  [PASS] ${name} (${durationMs}ms)`);
    } catch (err) {
      const durationMs = Date.now() - started;
      const msg = err instanceof Error ? err.message : String(err);
      this.records.push({ name, passed: false, durationMs, error: msg });
      console.error(`  [FAIL] ${name} (${durationMs}ms): ${msg}`);
      throw err;
    }
  }

  printSummary(): { passed: number; failed: number } {
    const passed = this.records.filter((r) => r.passed).length;
    const failed = this.records.filter((r) => !r.passed).length;
    console.log("\n==========================================");
    console.log(`Verification Summary: ${passed} passed, ${failed} failed (${this.records.length} checks)`);
    console.log("==========================================");
    return { passed, failed };
  }
}
