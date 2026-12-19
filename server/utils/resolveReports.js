import Report from "../models/Report.js";
import Material from "../models/Material.js";
import Notification from "../models/Notification.js";

// Comments written on reports that are closed because the note was deleted.
export const MOD_REMOVED_COMMENT = "Note removed by a moderator";
export const UPLOADER_REMOVED_COMMENT = "Uploader removed the note";
export const ORPHAN_COMMENT = "The note is no longer available";

export const acceptedMessage = (title) =>
    `Your report for "${title || "a material"}" was accepted. The note has been removed.`;

// Closes every pending report on a note that is being deleted, so the moderator list and
// the reporter's "My reports" page agree. Call it AFTER the note has been deleted.
//
//   moderator removal -> status "accepted", reporters are notified
//   owner delete      -> status "resolved", no notification (nothing for the reporter to act on)
//
// `models` can be swapped in tests, so this runs without a database.
export async function resolveReportsForMaterial(
    materialId,
    { status, comment, reviewerId = null },
    models = { Report, Notification }
) {
    if (!["accepted", "resolved"].includes(status)) {
        throw new Error(`resolveReportsForMaterial: unsupported status "${status}"`);
    }

    const pending = await models.Report.find({ material: materialId, status: "pending" })
        .select("reportedBy materialSnapshot")
        .lean();
    if (pending.length === 0) return 0;

    await models.Report.updateMany(
        { _id: { $in: pending.map((r) => r._id) }, status: "pending" },
        { $set: { status, reviewedBy: reviewerId, moderatorComment: comment || "" } },
        { runValidators: true }
    );

    if (status === "accepted") {
        await models.Notification.insertMany(
            pending
                .filter((r) => r.reportedBy)
                .map((r) => ({
                    user: r.reportedBy,
                    type: "report_accepted",
                    message: acceptedMessage(r.materialSnapshot?.title),
                    relatedMaterial: materialId,
                }))
        );
    }
    return pending.length;
}

// One-off and idempotent: reports left "pending" by notes that were deleted before
// resolveReportsForMaterial existed. Safe to run on every start; once they are resolved
// there is nothing left to match.
export async function resolveOrphanReports(models = { Report, Material }) {
    const pending = await models.Report.find({ status: "pending" }).select("material").lean();
    if (pending.length === 0) return 0;

    const ids = [...new Set(pending.map((r) => String(r.material)))];
    const alive = new Set(
        (await models.Material.find({ _id: { $in: ids } }).select("_id").lean()).map((m) => String(m._id))
    );
    const orphanIds = pending.filter((r) => !alive.has(String(r.material))).map((r) => r._id);
    if (orphanIds.length === 0) return 0;

    await models.Report.updateMany(
        { _id: { $in: orphanIds }, status: "pending" },
        { $set: { status: "resolved", moderatorComment: ORPHAN_COMMENT } }
    );
    return orphanIds.length;
}
