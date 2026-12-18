// "sanu@gmail.com" -> "sa***@gmail.com". Moderators get enough to tell two people with the
// same name apart, without every moderator holding every student's full address.
export default function maskEmail(email) {
    if (typeof email !== "string" || !email.includes("@")) return email;
    const [local, domain] = email.split("@");
    return `${local.slice(0, 2)}***@${domain}`;
}
