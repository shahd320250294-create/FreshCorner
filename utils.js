/* utils.js
   Small helper functions used by all the other files. */

// Shows any error message to the user.
function showError(error) { alert(error.message); }

// Regular expression and error message for each input. PHP checks these again,
// because JavaScript checks can be bypassed.
// ^ = start, $ = end, {3,120} = length from 3 to 120.
const RULES = {
    name: [/^[A-Za-z ]{3,120}$/, "Name must contain 3 to 120 letters and spaces."],
    email: [/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, "Enter a valid email address."],
    password: [/^.{6,72}$/, "Password must be at least 6 characters."],
    address: [/^.{5,150}$/, "Address must be 5 to 150 characters."],
    phone: [/^[0-9+() -]{8,20}$/, "Enter a valid phone number."]
};

// Tests every value against its rule. Shows all errors together and
// returns true only if there are none.
function validate(values) {
    const errors = Object.keys(values)
        .filter(function (key) { return !RULES[key][0].test(values[key]); })
        .map(function (key) { return RULES[key][1]; });
    if (errors.length) alert(errors.join("\n"));
    return errors.length === 0;
}

// Returns the text of an input (by its id) without extra spaces.
function fieldValue(id) { return document.getElementById(id).value.trim(); }

// Formats a number as a price, for example 40.00 EGP.
function formatPrice(price) {
    return Number(price).toFixed(2) + " EGP";
}

// Security: turns characters like < and > into safe text before putting data in
// innerHTML. This prevents XSS (someone injecting their own HTML or script).
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// Fixes the image path, because pages are in different folders.
function getImagePath(image) {
    if (!image) return "";

    const inPages = location.pathname.includes("/pages/");

    if (inPages && image.startsWith("../")) {
        return image;
    }

    if (!inPages && image.startsWith("../")) {
        return image.substring(3);
    }

    return image;
}
