import mongoose from "mongoose";
import UserModel from "../models/User.js";
import Material from "../models/Material.js";
import validate from "../utils/validate.js";
import editSchema from "../joiSchemas/editSchema.js";

export const getProfile = async (req, res) => {
    const user = await UserModel.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "User not found" });

    const { name, email, program, branch, semester } = user;
    res.status(200).json({ name, email, program, branch, semester });
};

export const updateProfile = async (req, res) => {
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ error: "Request body cannot be empty" });
    }
    const { valid, error, value } = validate(editSchema, req.body);
    if (!valid) return res.status(400).json({ error });

    const updatedUser = await UserModel.findByIdAndUpdate(req.user.id, { $set: value }, { new: true, runValidators: true }).lean();
    if (!updatedUser) return res.status(404).json({ error: "User not found" });

    const { name, email, program, branch, semester } = updatedUser;
    res.status(200).json({ message: "Profile updated successfully", user: { name, email, program, branch, semester } });
};

// Numbers for the profile page: what the user shared and how it landed.
export const getProfileStats = async (req, res) => {
    const [mine, user] = await Promise.all([
        Material.aggregate([
            { $match: { uploadedBy: new mongoose.Types.ObjectId(req.user.id) } },
            { $group: { _id: null, uploads: { $sum: 1 }, upvotes: { $sum: { $size: { $ifNull: ["$upvotes", []] } } } } },
        ]),
        UserModel.findById(req.user.id).select("saved").lean(),
    ]);
    res.json({
        uploads: mine[0]?.uploads || 0,
        upvotes: mine[0]?.upvotes || 0,
        saved: user?.saved?.length || 0,
    });
};
