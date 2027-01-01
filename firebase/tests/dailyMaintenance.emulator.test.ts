import {createRequire} from "node:module";

import {beforeAll, describe, expect, test} from "vitest";

import {cleanupExpiredPairRetentionData} from "../functions/lib/index.js";

// 배포 단위와 같은 firebase-admin 인스턴스를 써야 같은 기본 앱을 본다.
const functionsRequire = createRequire(
  new URL("../functions/package.json", import.meta.url),
);
const {getAuth} = functionsRequire("firebase-admin/auth");
const {getFirestore, Timestamp} = functionsRequire("firebase-admin/firestore");

const DAY_MS = 24 * 60 * 60 * 1_000;
const run = () => cleanupExpiredPairRetentionData.run({
  scheduleTime: new Date().toISOString(),
});

async function pendingDeletion(
  uid: string,
  overrides: Record<string, unknown> = {},
): Promise<void> {
  const db = getFirestore();
  await getAuth().createUser({uid});
  await db.doc(`users/${uid}/privateCycles/current`).set({schemaVersion: 2});
  await db.doc(`accountDeletionStates/${uid}`).set({
    schemaVersion: 1,
    status: "in-progress",
    recoveryReceiptHash: "a".repeat(64),
    updatedAt: Timestamp.fromMillis(Date.now() - DAY_MS),
    ...overrides,
  });
}

const authUserExists = (uid: string): Promise<boolean> =>
  getAuth().getUser(uid).then(() => true, () => false);

describe("daily maintenance schedule", () => {
  beforeAll(() => {
    // 실제 프로젝트를 건드리지 않도록 에뮬레이터 연결을 먼저 확인한다.
    expect(process.env.FIRESTORE_EMULATOR_HOST).toBeTruthy();
    expect(process.env.FIREBASE_AUTH_EMULATOR_HOST).toBeTruthy();
    expect(process.env.GCLOUD_PROJECT).toBe("demo-cyclepair");
  });

  test("finishes interrupted deletions, expired tickets, and old invites in one run", async () => {
    const db = getFirestore();
    const now = Date.now();
    // 한 번에 5건씩 처리하므로 6건이면 두 묶음이 모두 끝나는지 드러난다.
    const interrupted = Array.from({length: 6}, (_, index) => `daily-deletion-${index}`);
    await Promise.all(interrupted.map(uid => pendingDeletion(uid)));
    await pendingDeletion("daily-deletion-busy", {
      leaseOwner: "another-worker",
      leaseExpiresAt: Timestamp.fromMillis(now + 10 * 60 * 1_000),
    });
    await db.doc("accountExportTickets/expired").set({
      uid: "ticket-owner",
      expiresAt: Timestamp.fromMillis(now - 1_000),
    });
    await db.doc("accountExportStates/ticket-owner").set({activeTicketHash: "expired"});
    await db.doc("accountExportTickets/valid").set({
      uid: "ticket-owner-2",
      expiresAt: Timestamp.fromMillis(now + 5 * 60 * 1_000),
    });
    await db.doc("pairInvites/old").set({expiresAt: Timestamp.fromMillis(now - 8 * DAY_MS)});
    await db.doc("pairInvites/recent").set({expiresAt: Timestamp.fromMillis(now - DAY_MS)});

    await run();

    for (const uid of interrupted) {
      expect((await db.doc(`accountDeletionStates/${uid}`).get()).data()?.status).toBe("completed");
      expect((await db.doc(`users/${uid}/privateCycles/current`).get()).exists).toBe(false);
      expect(await authUserExists(uid)).toBe(false);
    }
    expect((await db.doc("accountDeletionStates/daily-deletion-busy").get()).data()?.status)
      .toBe("in-progress");
    expect(await authUserExists("daily-deletion-busy")).toBe(true);
    expect((await db.doc("accountExportTickets/expired").get()).exists).toBe(false);
    expect((await db.doc("accountExportStates/ticket-owner").get()).exists).toBe(false);
    expect((await db.doc("accountExportTickets/valid").get()).exists).toBe(true);
    expect((await db.doc("pairInvites/old").get()).exists).toBe(false);
    expect((await db.doc("pairInvites/recent").get()).exists).toBe(true);
    await db.doc("accountDeletionStates/daily-deletion-busy").delete();
  });

  test("cleans the rest and fails the run when one deletion cannot finish", async () => {
    const db = getFirestore();
    await pendingDeletion("daily-deletion-broken", {recoveryReceiptHash: "invalid"});
    await db.doc("accountExportTickets/expired-again").set({
      uid: "ticket-owner",
      expiresAt: Timestamp.fromMillis(Date.now() - 1_000),
    });

    await expect(run()).rejects.toThrow("could not be finalized");

    expect((await db.doc("accountExportTickets/expired-again").get()).exists).toBe(false);
    expect(await authUserExists("daily-deletion-broken")).toBe(true);
    await db.doc("accountDeletionStates/daily-deletion-broken").delete();
  });
});
