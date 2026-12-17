export const MATERIAL_TYPES = [
    { value: "notes", label: "Notes" },
    { value: "pyq", label: "Previous year papers" },
    { value: "syllabus", label: "Syllabus" },
    { value: "assignment", label: "Assignments" },
    { value: "other", label: "Other" },
];

export const typeLabel = (value) => MATERIAL_TYPES.find((t) => t.value === value)?.label || "Notes";
