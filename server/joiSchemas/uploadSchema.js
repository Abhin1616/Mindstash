import Joi from "joi";
import PROGRAMS from "../config/programs.js";
import { looksLikeAcronym, ACRONYM_MESSAGE } from "../utils/subject.js";

const uploadSchema = Joi.object({
    title: Joi.string().trim().max(100).required().messages({
        "string.empty": "Title is required",
        "string.max": "Title must be under 100 characters"
    }),

    description: Joi.string().trim().max(500).required().messages({
        "string.empty": "Description is required",
        "string.max": "Description must be under 500 characters"
    }),

    subject: Joi.string().trim().min(2).max(80).pattern(/[\p{L}\p{N}]/u).required()
        .custom((value, helpers) => (looksLikeAcronym(value) ? helpers.message(ACRONYM_MESSAGE) : value))
        .messages({
        "string.empty": "Subject is required",
        "any.required": "Subject is required",
        "string.min": "Subject must be at least 2 characters",
        "string.max": "Subject must be under 80 characters",
        "string.pattern.base": "Subject must contain letters or numbers"
    }),

    // Optional, shown next to the subject. Never used for grouping.
    courseCode: Joi.string().trim().max(20).allow("").default("").messages({
        "string.max": "Course code must be under 20 characters"
    }),

    type: Joi.string().valid("notes", "pyq", "syllabus", "assignment", "other").default("notes").messages({
        "any.only": "Invalid material type"
    }),

    program: Joi.string().trim().required().messages({
        "any.required": "Program is required",
        "string.empty": "Program is required"
    }),

    branch: Joi.string().trim().required().messages({
        "any.required": "Branch is required",
        "string.empty": "Branch is required"
    }),

    semester: Joi.number().integer().min(1).required().custom((value, helpers) => {
        const { program, branch } = helpers?.state?.ancestors?.[0];

        if (!program || !branch) {
            return helpers.message("Program and branch are required to validate semester");
        }

        const foundProgram = PROGRAMS.find(p => p.name.trim().toLowerCase() === program.trim().toLowerCase());
        const foundBranch = foundProgram?.branches.find(b => b.name.trim().toLowerCase() === branch.trim().toLowerCase());

        if (!foundBranch) {
            return helpers.message("Invalid branch for selected program");
        }

        if (value < 1 || value > foundBranch.semesters) {
            return helpers.message(`Semester must be between 1 and ${foundBranch.semesters}`);
        }

        return value;
    }).messages({
        "number.base": "Semester must be a valid number",
        "number.min": "Semester must be at least 1",
        "any.required": "Semester is required"
    })
}).required();

export default uploadSchema;