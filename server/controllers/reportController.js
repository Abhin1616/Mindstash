import maskEmail from "../utils/maskEmail.js";
import Report from "../models/Report.js";
import Material from "../models/Material.js";
import Notification from "../models/Notification.js";
import validate from "../utils/validate.js";
import reportSchema from "../joiSchemas/reportSchema.js";
import getPublicId from "../utils/getPublicId.js";
import { cloudinary } from "../cloudinary/index.js";
import handleReportSchema from "../joiSchemas/handleReportSchema.js";
import RULES from "../config/rules.js";
import { resolveReportsForMaterial, MOD_REMOVED_COMMENT } from "../utils/resolveReports.js";


export const getMyReports = async (req, res) => {
    const reports = await Report.find({ reportedBy: req.user.id })
        .sort({ createdAt: -1 })
        .populate("material");
    const result = reports.map(report => ({
        _id: report._id,
        // Safety net: a pending report can never point at a deleted note.
        status: report.status === "pending" && !report.material ? "resolved" : report.status,
        materialId: report.material?._id || null,
        isMaterialDeleted: !report.material,
        materialTitle: report.material?.title || report.materialSnapshot?.title || "Unknown",
        snapshot: report.materialSnapshot,
        createdAt: report.createdAt,
        reason: report.reason,
        brokenRules: report.brokenRules,
        moderatorComment: report.status === "pending" && !report.material && !report.moderatorComment
            ? "The note is no longer available"
            : report.moderatorComment
    }));

    res.status(200).json(result);
};

export const submitReport = async (req, res) => {
    const { valid, error, value } = validate(reportSchema, req.body);
    if (!valid) return res.status(400).json({ error });

    const { materialId, reason, brokenRules } = value;

    const existingReport = await Report.findOne({
        material: materialId,
        reportedBy: req.user.id
    });

    if (existingReport) {
        return res.status(400).json({ error: "You have already reported this material." });
    }

    const lastReport = await Report.findOne({ reportedBy: req.user.id })
        .sort({ createdAt: -1 })
        .select("createdAt");
    if (lastReport) {
        const secondsDiff = (Date.now() - new Date(lastReport.createdAt)) / 1000;
        if (secondsDiff < 180) {
            return res.status(429).json({ error: "Please wait before reporting again." });
        }
    }

    const material = await Material.findById(materialId).populate("uploadedBy", "name");
    if (!material) return res.status(404).json({ error: "Material not found" });
    if (material.uploadedBy._id.toString() === req.user.id) {
        return res.status(400).json({ error: "You cannot report your own material." });
    }
    const materialSnapshot = {
        title: material.title,
        program: material.program,
        branch: material.branch,
        semester: material.semester,
        uploadedBy: {
            _id: material.uploadedBy._id,
            name: material.uploadedBy.name
        }
    };

    let newReport;
    try {
        newReport = await Report.create({
            material: materialId,
            materialSnapshot,
            reportedBy: req.user.id,
            reason,
            brokenRules
        });
    } catch (err) {
        // Two quick clicks: the unique index rejects the second one.
        if (err.code === 11000) return res.status(400).json({ error: "You have already reported this material." });
        throw err;
    }

    res.status(201).json({ message: "Report submitted successfully", report: newReport });
};

// ✅ Unified moderation route: /reports/moderation?status=pending|accepted|rejected|resolved|all
export const getModerationReports = async (req, res) => {
    const { status = "pending" } = req.query;
    const validStatuses = ["pending", "accepted", "rejected", "resolved", "all"];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status filter" });
    }

    const filter = status === "all" ? {} : { status };

    const reports = await Report.find(filter)
        .sort({ createdAt: -1 })
        .populate([
            { path: "material", populate: { path: "uploadedBy", select: "name email" } },
            { path: "reportedBy", select: "name email" },
            { path: "reviewedBy", select: "name" }
        ]);


    const filteredReports = reports.filter(report => {
        // Exclude if material is deleted and status is pending
        if (report.status === "pending" && !report.material) return false;

        // Exclude if current user is the uploader of the material
        if (report.material && report.material.uploadedBy?._id?.toString() === req.user.id) {
            return false;
        }

        return true;
    });

    const result = filteredReports.map(report => ({
        _id: report._id,
        status: report.status,
        reason: report.reason,
        brokenRules: report.brokenRules,
        moderatorComment: report.moderatorComment,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        reportedBy: report.reportedBy && {
            _id: report.reportedBy._id,
            name: report.reportedBy.name,
            email: maskEmail(report.reportedBy.email)
        },
        reviewedBy: report.reviewedBy && {
            _id: report.reviewedBy._id,
            name: report.reviewedBy.name
        },
        materialId: report.material?._id || null,
        isMaterialDeleted: !report.material,
        materialTitle: report.material?.title || report.materialSnapshot?.title || "Unknown",
        snapshot: report.materialSnapshot,
        uploadedBy: report.material?.uploadedBy && {
            _id: report.material.uploadedBy._id,
            name: report.material.uploadedBy.name,
            email: maskEmail(report.material.uploadedBy.email)
        }
    }));


    res.status(200).json(result);
};


export const handleReport = async (req, res) => {
    const { valid, error } = validate(handleReportSchema, req.body);
    if (!valid) return res.status(400).json({ error });

    const { action, comment } = req.body;

    const report = await Report.findById(req.params.id).populate("reportedBy", "_id");
    if (!report) return res.status(404).json({ error: "Report not found" });
    if (report.status !== "pending") return res.status(400).json({ error: "Report already reviewed" });

    if (action === "reject") {
        report.status = "rejected";
        report.reviewedBy = req.user.id;
        report.moderatorComment = comment || "";
        await report.save();

        if (report.reportedBy?._id) {
            await Notification.create({
                user: report.reportedBy._id,
                type: "report_reject",
                message: `Your report for "${report.materialSnapshot?.title || "a material"}" was rejected.`,
                relatedMaterial: report.material
            });
        }
        return res.status(200).json({ message: "Report rejected successfully" });
    }

    // accept: remove the note first. If that fails, the report stays pending so it can be retried.
    const material = await Material.findById(report.material);
    if (material) {
        try {
            const publicId = getPublicId(material.fileUrl);
            if (publicId) await cloudinary.uploader.destroy(publicId);
            await Material.deleteOne({ _id: material._id });
        } catch (err) {
            console.error("Error deleting material:", err);
            return res.status(500).json({ error: "Failed to delete the note. The report is still pending." });
        }

        const brokenRuleTitles = (report.brokenRules || []).map(id => {
            const rule = RULES.find(r => r.id === id);
            return rule ? rule.title : null;
        }).filter(Boolean);
        const ruleList = brokenRuleTitles.length ? ` Violated rules: ${brokenRuleTitles.join(", ")}.` : "";
        await Notification.create({
            user: material.uploadedBy,
            type: "material_deleted",
            message: `Your upload titled "${material.title}" was removed for violating community guidelines.${ruleList}`,
            relatedMaterial: material._id
        });
    }

    // Accepts this report and any other pending report on the same note, and notifies each reporter.
    const closed = await resolveReportsForMaterial(report.material, {
        status: "accepted",
        comment: comment || MOD_REMOVED_COMMENT,
        reviewerId: req.user.id
    });
    if (closed === 0) {
        // Another moderator closed it between our check and now; nothing more to do.
        return res.status(400).json({ error: "Report already reviewed" });
    }

    res.status(200).json({ message: "Report accepted successfully" });
};
