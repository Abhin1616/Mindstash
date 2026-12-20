import { escapeRegex } from "./escapeRegex.js";

const FIELDS = ["title", "subject", "courseCode", "description"];

// Every word must appear in at least one of the searchable fields.
// "database management" matches notes containing both words, not either.
// Returns null when there is nothing to search for.
export const buildSearchFilter = (search) => {
    if (typeof search !== "string" || !search.trim()) return null;
    const words = search.trim().slice(0, 100).split(/\s+/).slice(0, 6);
    return {
        $and: words.map((word) => {
            const re = escapeRegex(word);
            return { $or: FIELDS.map((f) => ({ [f]: { $regex: re, $options: "i" } })) };
        }),
    };
};
