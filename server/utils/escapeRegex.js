// Escapes user input so it is matched literally inside a MongoDB $regex.
export const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
