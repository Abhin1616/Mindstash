export const MATERIAL_TYPES = [
    { value: "notes", label: "Notes" },
    { value: "pyq", label: "Previous year papers" },
    { value: "syllabus", label: "Syllabus" },
    { value: "assignment", label: "Assignments" },
    { value: "other", label: "Other" },
];

export const typeLabel = (value) => MATERIAL_TYPES.find((t) => t.value === value)?.label || "Notes";

export const semesterLabel = (n, short = false) => `${short ? "Sem" : "Semester"} ${n}`;

// Rule ids come from the server as snake_case keys. Prefer the server's title; this is the fallback.
export const humanizeRuleId = (id = "") => {
    const text = String(id).replace(/_/g, " ").trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
};
