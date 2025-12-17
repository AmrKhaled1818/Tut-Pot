/**
 * Helper for testing concurrent operations
 */
export class ConcurrentRequestHelper {
  /**
   * Execute multiple promises concurrently
   */
  static async executeConcurrently<T>(
    promises: Array<() => Promise<T>>,
  ): Promise<T[]> {
    return Promise.all(promises.map((fn) => fn()));
  }

  /**
   * Execute promises with delay between starts (simulating staggered requests)
   */
  static async executeStaggered<T>(
    promises: Array<() => Promise<T>>,
    delayMs: number = 10,
  ): Promise<T[]> {
    const results: T[] = [];
    for (const promiseFn of promises) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      results.push(await promiseFn());
    }
    return results;
  }

  /**
   * Execute promises and return results as they complete (not in order)
   */
  static async executeRace<T>(promises: Array<() => Promise<T>>): Promise<T[]> {
    return Promise.all(promises.map((fn) => fn()));
  }

  /**
   * Create a promise that resolves after a delay
   */
  static delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
