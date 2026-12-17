import Joi from "joi";
import Material from "../models/Material.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import UserModel from "../models/User.js";
import { cloudinary } from "../cloudinary/index.js";
import validate from "../utils/validate.js";
import uploadSchema from "../joiSchemas/uploadSchema.js";
import { isValidProgram, isValidBranch, isValidSemester } from "../utils/configValidate.js";
import getPublicId from "../utils/getPublicId.js";
import findOwnedMaterial from "../utils/findOwnedMaterial.js";
import Notification from "../models/Notification.js";
import RULES from "../config/rules.js";
import modDeleteSchema from "../joiSchemas/modDeleteSchema.js";
import mongoose from "mongoose";

export const MATERIAL_TYPES = ["notes", "pyq", "syllabus", "assignment", "other"];

const normalize = val => val && val.toLowerCase() !== 'all' ? val : undefined;

export const uploadMaterial = async (req, res) => {
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: "Request body cannot be empty" });
    }

    try {
        const user = await UserModel.findById(req.user.id).lean();
        if (!user) throw new Error("User not found");

        const { valid, error, value } = validate(uploadSchema, req.body);

        if (!valid) {
            if (req.file?.filename) await cloudinary.uploader.destroy(req.file.filename);
            return res.status(400).json({ error });
        }

        if (!req.file?.path || !req.file?.mimetype) {
            return res.status(400).json({ error: "File upload missing or failed" });
        }

        const fileType = req.file.mimetype === "application/pdf" ? "pdf" : "image";

        const material = await Material.create({
            title: value.title,
            description: value.description || "",
            fileUrl: req.file.path,
            fileType,
            program: value.program,
            branch: value.branch,
            semester: value.semester,
            subject: value.subject || "",
            type: value.type || "notes",
            uploadedBy: user._id
        });

        return res.status(201).json({ message: "Material uploaded successfully", material });

    } catch (err) {
        if (req.file?.filename) {
            try {
                await cloudinary.uploader.destroy(req.file.filename);
            } catch (cloudErr) {
                console.error("Failed to clean up uploaded file:", cloudErr.message);
            }
        }

        console.error("Upload error:", err.message);
        return res.status(500).json({ error: "Internal server error" });
    }
};


export const deleteMaterial = async (req, res) => {
    const material = await findOwnedMaterial(req.params.id, req.user.id);
    if (!material) return res.status(404).json({ error: "Material not found or not owned by you" });

    const publicId = getPublicId(material.fileUrl);

    const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });

    if (result.result !== 'ok') {
        return res.status(500).json({
            error: "Failed to delete file from Cloudinary. Database unchanged.",
            cloudinaryResponse: result,
        });
    }

    await material.deleteOne();
    res.status(200).json({ message: "Material deleted successfully" });
};
const editSchema = Joi.object({
    title: Joi.string().trim().min(1).max(100),
    description: Joi.string().trim().max(500).allow(""),
    subject: Joi.string().trim().max(80).allow(""),
    type: Joi.string().valid(...MATERIAL_TYPES),
}).min(1);

// Owner or moderator can fix a note's title, description, subject and type.
export const updateMaterial = async (req, res) => {
    const { error, value } = editSchema.validate(req.body || {});
    if (error) return res.status(400).json({ error: error.details[0].message });

    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid ID" });
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ error: "Material not found" });
    const isOwner = String(material.uploadedBy) === String(req.user.id);
    if (!isOwner && req.user.role !== "moderator") {
        return res.status(403).json({ error: "You can only edit your own uploads" });
    }

    Object.assign(material, value);
    await material.save();
    res.json({
        message: "Updated",
        material: { _id: material._id, title: material.title, description: material.description, subject: material.subject, type: material.type },
    });
};

export const deleteMaterialAsModerator = async (req, res) => {
    const { error } = modDeleteSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ error: "Material not found" });

    const { brokenRules } = req.body;

    try {
        const publicId = getPublicId(material.fileUrl);
        await cloudinary.uploader.destroy(publicId);
        await Material.deleteOne({ _id: material._id });

        const brokenRuleTitles = brokenRules.map(id => {
            const rule = RULES.find(r => r.id === id);
            return rule ? rule.title : null;
        }).filter(Boolean);

        const ruleList = brokenRuleTitles.length
            ? ` Violated rules: ${brokenRuleTitles.join(", ")}.`
            : "";

        const message = `Your upload titled "${material.title}" was removed by a moderator for violating community guidelines.${ruleList}`;

        await Notification.create({
            user: material.uploadedBy,
            message
        });

        return res.status(200).json({ message: "Material deleted successfully by moderator" });
    } catch (err) {
        console.error("Error deleting material:", err);
        return res.status(500).json({ error: "Failed to delete material" });
    }
};

export const getMaterials = async (req, res) => {
    const { program, branch, semester, search, type, subject, sort = 'recent', page = 1, limit = 10 } = req.query;
    const normalizedProgram = normalize(program);
    const normalizedBranch = normalize(branch);
    const semesterNum = Number(semester);

    // Validation checks
    if (!normalizedProgram && (normalizedBranch || !isNaN(semesterNum)))
        return res.status(400).json({ error: "Program must be specified to filter by branch or semester" });

    if (normalizedProgram && !isValidProgram(normalizedProgram))
        return res.status(400).json({ error: "Invalid program" });

    if (normalizedBranch && !isValidBranch(normalizedProgram, normalizedBranch))
        return res.status(400).json({ error: "Invalid branch for selected program" });

    if (!isNaN(semesterNum) &&
        (!normalizedProgram || !normalizedBranch || !isValidSemester(normalizedProgram, normalizedBranch, semesterNum)))
        return res.status(400).json({ error: "Invalid semester for selected program and branch" });

    // Filter construction
    const filter = {};
    if (normalizedProgram) filter.program = normalizedProgram;
    if (normalizedBranch) filter.branch = normalizedBranch;
    if (!isNaN(semesterNum)) filter.semester = semesterNum;

    if (typeof type === "string" && MATERIAL_TYPES.includes(type)) {
        // Uploads made before the type field existed count as notes.
        filter.type = type === "notes" ? { $in: ["notes", null] } : type;
    }
    if (typeof subject === "string" && subject.trim()) {
        filter.subject = { $regex: `^${escapeRegex(subject.trim().slice(0, 80))}$`, $options: "i" };
    }

    // Search logic
    if (typeof search === "string" && search.trim()) {
        const searchWords = search.trim().slice(0, 100).split(/\s+/).slice(0, 6);
        filter.$or = searchWords.flatMap(word => ([
            { title: { $regex: escapeRegex(word), $options: 'i' } },
            { subject: { $regex: escapeRegex(word), $options: 'i' } },
            { description: { $regex: escapeRegex(word), $options: 'i' } }
        ]));
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // Sort: "top"
    if (sort === "top") {
        const pipeline = [
            { $match: filter },
            {
                $lookup: {
                    from: "users",
                    localField: "uploadedBy",
                    foreignField: "_id",
                    as: "uploadedBy"
                }
            },
            { $unwind: "$uploadedBy" },
            { $match: { "uploadedBy.isBanned": false } },
            { $addFields: { upvoteCount: { $size: "$upvotes" } } },
            { $sort: { upvoteCount: -1, createdAt: -1 } },
            { $skip: skip },
            { $limit: limitNum },
            {
                $project: {
                    title: 1, description: 1, fileUrl: 1, fileType: 1, subject: 1, type: 1,
                    program: 1, branch: 1, semester: 1, createdAt: 1, upvotes: 1,
                    uploadedBy: {
                        _id: "$uploadedBy._id",
                        name: "$uploadedBy.name"
                    }
                }
            }
        ];

        const [materials, totalCount] = await Promise.all([
            Material.aggregate(pipeline),
            Material.aggregate([
                { $match: filter },
                {
                    $lookup: {
                        from: "users",
                        localField: "uploadedBy",
                        foreignField: "_id",
                        as: "uploadedBy"
                    }
                },
                { $unwind: "$uploadedBy" },
                { $match: { "uploadedBy.isBanned": false } },
                { $count: "total" }
            ]).then(r => r[0]?.total || 0)
        ]);

        return res.status(200).json({
            materials,
            totalCount,
            page: pageNum,
            totalPages: Math.ceil(totalCount / limitNum)
        });
    }

    // Sort: "recent" (with aggregation for accurate count)
    const [materialsRaw, totalCount] = await Promise.all([
        Material.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .populate({
                path: 'uploadedBy',
                select: 'name isBanned email _id',
                match: { isBanned: false }
            })
            .lean(),
        Material.aggregate([
            { $match: filter },
            {
                $lookup: {
                    from: "users",
                    localField: "uploadedBy",
                    foreignField: "_id",
                    as: "uploadedBy"
                }
            },
            { $unwind: "$uploadedBy" },
            { $match: { "uploadedBy.isBanned": false } },
            { $count: "total" }
        ]).then(r => r[0]?.total || 0)
    ]);

    const materials = materialsRaw.filter(m => m.uploadedBy);

    return res.status(200).json({
        materials,
        totalCount,
        page: pageNum,
        totalPages: Math.ceil(totalCount / limitNum)
    });
};
export const getMaterialById = async (req, res) => {
    const { id } = req.params;

    const material = await Material.findById(id).populate("uploadedBy", "name");

    if (!material) {
        return res.status(404).json({ message: "Material not found" });
    }

    res.json(material);
};
export const getMyUploads = async (req, res) => {
    const myUploads = await Material.find({ uploadedBy: req.user.id })
        .sort({ createdAt: -1 })
        .populate('uploadedBy', 'name')
        .lean();
    res.status(200).json({
        materialCount: myUploads.length,
        materials: myUploads
    });

};

export const toggleUpvote = async (req, res) => {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ error: "Material not found" });
    const userId = req.user.id;
    const alreadyUpvoted = material.upvotes.includes(userId);
    material.upvotes = alreadyUpvoted
        ? material.upvotes.filter(uid => uid.toString() !== userId)
        : [...material.upvotes, userId];
    await material.save();
    res.status(200).json({
        message: alreadyUpvoted ? "Upvote removed" : "Upvoted successfully",
        totalUpvotes: material.upvotes.length
    });
};


// ---- Public single-material view (for shareable links) ----
export const getPublicMaterial = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: "Material not found" });

    const material = await Material.findById(id)
        .populate({ path: "uploadedBy", select: "name isBanned _id" })
        .lean();
    if (!material || !material.uploadedBy || material.uploadedBy.isBanned) {
        return res.status(404).json({ error: "Material not found" });
    }
    delete material.uploadedBy.isBanned;
    res.json(material);
};

// ---- Subjects within a filter, with note counts (for browse chips + upload suggestions) ----
export const getSubjects = async (req, res) => {
    const { program, branch, semester } = req.query;
    const match = { subject: { $nin: ["", null] } };
    const p = normalize(program), b = normalize(branch), s = Number(semester);
    if (typeof p === "string") match.program = p;
    if (typeof b === "string") match.branch = b;
    if (!isNaN(s) && semester !== undefined && semester !== "all") match.semester = s;

    const rows = await Material.aggregate([
        { $match: match },
        { $group: { _id: { $toLower: "$subject" }, name: { $first: "$subject" }, count: { $sum: 1 } } },
        { $sort: { count: -1, name: 1 } },
        { $limit: 60 },
        { $project: { _id: 0, name: 1, count: 1 } }
    ]);
    res.json({ subjects: rows });
};

// Public numbers for the landing page
export const getStats = async (req, res) => {
    const [notes, subjects, branches, contributors] = await Promise.all([
        Material.countDocuments({}),
        Material.distinct("subject", { subject: { $nin: ["", null] } }),
        Material.aggregate([{ $group: { _id: { p: "$program", b: "$branch" } } }, { $count: "n" }]),
        Material.distinct("uploadedBy"),
    ]);
    res.set("Cache-Control", "public, max-age=300");
    res.json({
        notes,
        subjects: subjects.length,
        branches: branches[0]?.n || 0,
        contributors: contributors.length,
    });
};

// ---- Saved ("My stash") ----
export const toggleSave = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: "Material not found" });
    if (!(await Material.exists({ _id: id }))) return res.status(404).json({ error: "Material not found" });

    const user = await UserModel.findById(req.user.id).select("saved");
    if (!user) return res.status(404).json({ error: "User not found" });

    const already = user.saved.some(m => m.toString() === id);
    if (already) user.saved.pull(id);
    else user.saved.push(id);
    await user.save({ validateModifiedOnly: true });
    res.json({ saved: !already });
};

export const getSavedIds = async (req, res) => {
    const user = await UserModel.findById(req.user.id).select("saved").lean();
    res.json({ ids: (user?.saved || []).map(String) });
};

export const getSaved = async (req, res) => {
    const user = await UserModel.findById(req.user.id).select("saved").lean();
    const ids = user?.saved || [];
    const materials = await Material.find({ _id: { $in: ids } })
        .populate({ path: "uploadedBy", select: "name isBanned _id", match: { isBanned: false } })
        .lean();
    // newest-saved first
    const order = new Map(ids.map((id, i) => [String(id), i]));
    materials.sort((a, b) => order.get(String(b._id)) - order.get(String(a._id)));
    res.json({ materials: materials.filter(m => m.uploadedBy) });
};
