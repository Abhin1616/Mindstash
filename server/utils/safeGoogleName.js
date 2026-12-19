import cleanName from "./cleanName.js";

// The User model only accepts 2-40 Latin letters and spaces, but Google display names can be
// anything ("José", "अभिन", one letter, very long). Turn them into something that saves, instead
// of failing every sign-in for that person. They can change the name later on the profile page.
const fold = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}+/gu, ""); // José -> Jose
const latin = (s) => cleanName(fold(s)).replace(/[^A-Za-z ]+/g, "").replace(/\s+/g, " ").trim().slice(0, 40).trim();

export default function safeGoogleName(displayName, email) {
    let name = latin(displayName);
    if (name.length < 2) name = latin(String(email ?? "").split("@")[0].replace(/[^A-Za-z]+/g, " "));
    return name.length >= 2 ? name : "Student";
}
