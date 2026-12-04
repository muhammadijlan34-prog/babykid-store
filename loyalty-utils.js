/* Shared helpers for the Rewards pages */

export const WHATSAPP_NUMBER = "919995953131";

export const LOYALTY_DEFAULTS = {
    required: 5,          /* counted purchases needed */
    minBill: 700,         /* smallest bill that counts */
    publicValue: 1000,    /* free item value shown on the website */
    staffValue: 1500,     /* highest value staff may allow (admin only) */
    validityMonths: 0     /* 0 = never expires */
};

/* last 10 digits of a phone number, or "" if it does not look valid */
export function cleanPhone(value) {
    const digits = String(value || "").replace(/\D/g, "");
    const last10 = digits.slice(-10);
    return last10.length === 10 ? last10 : "";
}

/* key used inside Firebase paths for a person's name */
export function nameKey(name) {
    return String(name || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/[.#$\[\]\/]/g, "-");
}

/* "Riya Kumar" -> "Riya K." (shown on the public board) */
export function boardName(name) {
    const parts = String(name || "").trim().split(/\s+/);
    if (parts.length < 2) return parts[0] || "";
    return parts[0] + " " + parts[1].charAt(0).toUpperCase() + ".";
}

export function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
