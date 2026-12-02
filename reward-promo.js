import { db } from "./firebase.js";

import {
    ref
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

import { onValueCached } from "./fast-data.js";
import { LOYALTY_DEFAULTS, ordinal } from "./loyalty-utils.js";

/* fills the numbers in the home page rewards strip from the admin settings */
onValueCached(
    ref(db, "settings/loyalty"),
    (snapshot) => {
        const s = { ...LOYALTY_DEFAULTS, ...(snapshot.val() || {}) };

        const values = {
            required: s.required,
            next: ordinal(Number(s.required) + 1),
            value: s.publicValue
        };

        Object.keys(values).forEach((name) => {
            document
                .querySelectorAll('#reward-promo [data-rw="' + name + '"]')
                .forEach((el) => {
                    el.textContent = values[name];
                });
        });
    },
    (error) => console.warn("Reward promo:", error)
);
