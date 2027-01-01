import {describe, expect, test, vi} from "vitest";

import {runDailyMaintenance} from "../src/services/dailyMaintenance.js";

describe("daily maintenance", () => {
  test("runs every task in order and resolves when all succeed", async () => {
    const order: string[] = [];
    await runDailyMaintenance([
      async () => void order.push("first"),
      async () => void order.push("second"),
    ]);
    expect(order).toEqual(["first", "second"]);
  });

  test("keeps running after a failure and reports every cause at the end", async () => {
    const last = vi.fn(async () => undefined);
    await expect(runDailyMaintenance([
      async () => {
        throw new Error("deletion: unavailable");
      },
      async () => {
        throw new Error("tickets: deadline-exceeded");
      },
      last,
    ])).rejects.toThrow("deletion: unavailable | tickets: deadline-exceeded");
    expect(last).toHaveBeenCalledOnce();
  });
});
