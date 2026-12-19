import test from "node:test";
import assert from "node:assert/strict";
import {
    resolveReportsForMaterial, resolveOrphanReports,
    MOD_REMOVED_COMMENT, UPLOADER_REMOVED_COMMENT, ORPHAN_COMMENT,
} from "../utils/resolveReports.js";

// Tiny in-memory stand-ins for the Mongoose models, so no database is needed.
const fakeModels = (reports, materials = []) => {
    const notifications = [];
    const match = (r, q) =>
        (!q.material || String(r.material) === String(q.material)) &&
        (!q.status || r.status === q.status) &&
        (!q._id || q._id.$in.includes(r._id));
    const chain = (rows) => ({ select: () => ({ lean: async () => rows }) });
    return {
        notifications,
        models: {
            Report: {
                find: (q) => chain(reports.filter((r) => match(r, q))),
                updateMany: async (q, upd) => {
                    reports.filter((r) => match(r, q)).forEach((r) => Object.assign(r, upd.$set));
                },
            },
            Material: { find: (q) => chain(materials.filter((m) => q._id.$in.includes(String(m._id)))) },
            Notification: { insertMany: async (docs) => { notifications.push(...docs); } },
        },
    };
};

const mk = (id, material, reportedBy, status = "pending") =>
    ({ _id: id, material, reportedBy, status, reviewedBy: null, moderatorComment: "", materialSnapshot: { title: "DBMS Unit 1" } });

test("moderator removal accepts pending reports and notifies every reporter", async () => {
    const reports = [mk("r1", "m1", "u1"), mk("r2", "m1", "u2"), mk("r3", "m2", "u3"), mk("r4", "m1", "u4", "rejected")];
    const { models, notifications } = fakeModels(reports);
    const n = await resolveReportsForMaterial("m1", { status: "accepted", comment: MOD_REMOVED_COMMENT, reviewerId: "mod1" }, models);

    assert.equal(n, 2);
    for (const r of reports.slice(0, 2)) {
        assert.equal(r.status, "accepted");
        assert.equal(r.reviewedBy, "mod1");
        assert.equal(r.moderatorComment, "Note removed by a moderator");
    }
    assert.equal(reports[2].status, "pending", "reports on other notes are untouched");
    assert.equal(reports[3].status, "rejected", "already-reviewed reports are untouched");
    assert.deepEqual(notifications.map((x) => x.user).sort(), ["u1", "u2"]);
    assert.ok(notifications.every((x) => x.type === "report_accepted"));
});

test("owner delete marks reports resolved and sends no notification", async () => {
    const reports = [mk("r1", "m1", "u1")];
    const { models, notifications } = fakeModels(reports);
    await resolveReportsForMaterial("m1", { status: "resolved", comment: UPLOADER_REMOVED_COMMENT }, models);
    assert.equal(reports[0].status, "resolved");
    assert.equal(reports[0].moderatorComment, "Uploader removed the note");
    assert.equal(notifications.length, 0);
});

test("no pending reports: nothing happens, and running twice is safe", async () => {
    const reports = [mk("r1", "m1", "u1")];
    const { models, notifications } = fakeModels(reports);
    const args = { status: "accepted", comment: MOD_REMOVED_COMMENT, reviewerId: "mod1" };
    assert.equal(await resolveReportsForMaterial("m1", args, models), 1);
    assert.equal(await resolveReportsForMaterial("m1", args, models), 0);
    assert.equal(notifications.length, 1);
});

test("unsupported status is rejected", async () => {
    const { models } = fakeModels([]);
    await assert.rejects(() => resolveReportsForMaterial("m1", { status: "rejected" }, models));
});

test("migration resolves only pending reports whose note is gone, and is idempotent", async () => {
    const reports = [mk("r1", "gone", "u1"), mk("r2", "alive", "u2"), mk("r3", "gone", "u3", "accepted")];
    const { models } = fakeModels(reports, [{ _id: "alive" }]);
    assert.equal(await resolveOrphanReports(models), 1);
    assert.equal(reports[0].status, "resolved");
    assert.equal(reports[0].moderatorComment, ORPHAN_COMMENT);
    assert.equal(reports[1].status, "pending");
    assert.equal(reports[2].status, "accepted");
    assert.equal(await resolveOrphanReports(models), 0);
});
