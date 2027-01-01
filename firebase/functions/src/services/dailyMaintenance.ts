/**
 * Run unrelated cleanups inside one scheduled invocation.
 *
 * Cloud Scheduler bills per schedule, so cleanups that only need a daily run
 * share one. A failing task must not stop the others, and the run must still
 * fail at the end so Cloud Scheduler retries it. Every task is idempotent.
 *
 * firebase-functions logs only `error.message`, so the causes are joined there.
 */
export async function runDailyMaintenance(
  tasks: readonly (() => Promise<void>)[],
): Promise<void> {
  const causes: string[] = [];
  for (const task of tasks) {
    try {
      await task();
    } catch (error) {
      causes.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (causes.length > 0) throw new Error(causes.join(" | "));
}
