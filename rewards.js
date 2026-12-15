import { db } from "./firebase.js";

import {
    ref,
    get
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

import { onValueCached } from "./fast-data.js";

import {
    WHATSAPP_NUMBER,
    LOYALTY_DEFAULTS,
    cleanPhone,
    nameKey,
    ordinal
} from "./loyalty-utils.js";

let settings = { ...LOYALTY_DEFAULTS };

const form = document.getElementById("rw-form");
const nameInput = document.getElementById("rw-name");
const phoneInput = document.getElementById("rw-phone");
const resultBox = document.getElementById("rw-result");
const boardSection = document.getElementById("rw-board-section");
const boardEl = document.getElementById("rw-board");

const CHECK =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

/* ---------- numbers from the admin settings ---------- */

function setText(selector, value) {
    document.querySelectorAll(selector).forEach((el) => {
        el.textContent = value;
    });
}

function applySettings() {
    setText('[data-rw="required"]', settings.required);
    setText('[data-rw="next"]', ordinal(Number(settings.required) + 1));
    setText('[data-rw="value"]', settings.publicValue);
    setText('[data-rw="minbill"]', settings.minBill);

    const validity = document.getElementById("rw-validity-text");

    if (validity) {
        const months = Number(settings.validityMonths) || 0;

        validity.textContent =
            months > 0
                ? ", valid for purchases within " +
                  (months % 12 === 0
                      ? months / 12 + (months === 12 ? " year" : " years")
                      : months + " months")
                : "";
    }
}

onValueCached(
    ref(db, "settings/loyalty"),
    (snapshot) => {
        settings = { ...LOYALTY_DEFAULTS, ...(snapshot.val() || {}) };
        applySettings();
    },
    (error) => console.warn("Rewards settings:", error)
);

applySettings();

/* ---------- progress dots ---------- */

function dotsHtml(count, ready, cls) {
    let html = "";
    const required = Number(settings.required) || 5;

    for (let i = 0; i < required; i++) {
        html += i < count
            ? '<span class="' + cls + ' on">' + CHECK + "</span>"
            : '<span class="' + cls + '"></span>';
    }

    html += '<span class="' + cls + ' gift">★</span>';
    return html;
}

/* ---------- check my rewards ---------- */

form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const phone = cleanPhone(phoneInput.value);
    const key = nameKey(nameInput.value);

    resultBox.hidden = false;

    document.getElementById("rw-top")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    if (!key || !phone) {
        resultBox.className = "rw-res";
        resultBox.innerHTML =
            "<p>Please enter your name and a 10-digit phone number.</p>";
        return;
    }

    resultBox.className = "rw-res";
    resultBox.innerHTML = "<p>Checking...</p>";

    try {
        const snapshot = await get(
            ref(db, "loyaltyPublic/" + phone + "/" + key)
        );

        const data = snapshot.exists() ? snapshot.val() : null;

        if (!data) {
            resultBox.innerHTML =
                "<h3>Not found yet</h3>" +
                "<p>We could not find this name and number. Use the same name as on your bill. " +
                "If you shopped recently, send your bill on WhatsApp below.</p>";
            return;
        }

        const count = Number(data.count) || 0;
        const required = Number(settings.required) || 5;
        const left = Math.max(required - count, 0);
        const first = nameInput.value.trim().split(/\s+/)[0];

        resultBox.innerHTML =
            "<h3>Hi " + first.replace(/[<>&"]/g, "") + "!</h3>" +
            '<div class="rw-dots">' + dotsHtml(count, data.ready, "rw-dot") + "</div>" +
            (data.ready
                ? "<p><b>Your next purchase is free</b>, up to ₹" +
                  settings.publicValue + ". Show this screen at the shop.</p>"
                : "<p><b>" + count + " of " + required + "</b> purchases done. " +
                  left + " more and your next purchase is free.</p>");

        if (data.ready) {
            resultBox.classList.add("ready");

            window.dispatchEvent(
                new CustomEvent("bk:celebrate", {
                    detail: { target: resultBox }
                })
            );
        }

    } catch (error) {
        console.error(error);
        resultBox.innerHTML =
            "<p>Could not check right now. Please try again in a moment.</p>";
    }
});

/* ---------- send my bill on WhatsApp (typed here, not in WhatsApp) ---------- */

const claimForm = document.getElementById("rw-claim-form");
const claimMsg = document.getElementById("cl-msg");

/* the two tabs: Check my rewards / Claim a purchase */
const tabCheck = document.getElementById("rw-tab-check");
const tabClaim = document.getElementById("rw-tab-claim");
const paneCheck = document.getElementById("rw-pane-check");
const paneClaim = document.getElementById("rw-pane-claim");

function showTab(which) {
    const claim = which === "claim";

    tabCheck?.classList.toggle("on", !claim);
    tabClaim?.classList.toggle("on", claim);
    tabCheck?.setAttribute("aria-selected", String(!claim));
    tabClaim?.setAttribute("aria-selected", String(claim));

    if (paneCheck) paneCheck.hidden = claim;
    if (paneClaim) paneClaim.hidden = !claim;

    if (claim) {
        /* start from what was typed in the check form */
        if (!document.getElementById("cl-name").value) {
            document.getElementById("cl-name").value = nameInput.value;
        }

        if (!document.getElementById("cl-phone").value) {
            document.getElementById("cl-phone").value = phoneInput.value;
        }
    }
}

tabCheck?.addEventListener("click", () => showTab("check"));
tabClaim?.addEventListener("click", () => showTab("claim"));

/* a link such as rewards.html#claim opens the claim tab straight away */
if (window.location.hash === "#claim") {
    showTab("claim");
}

claimForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const fields = {
        name: document.getElementById("cl-name"),
        phone: document.getElementById("cl-phone"),
        bill: document.getElementById("cl-bill"),
        amount: document.getElementById("cl-amount")
    };

    const name = fields.name.value.trim();
    const phone = cleanPhone(fields.phone.value);
    const bill = fields.bill.value.trim();
    const amount = Number(fields.amount.value);

    const bad = {
        name: !name,
        phone: !phone,
        bill: !bill,
        amount: !(amount > 0)
    };

    Object.keys(fields).forEach((key) => {
        fields[key].classList.toggle("bad", bad[key]);
    });

    if (Object.values(bad).some(Boolean)) {
        claimMsg.textContent =
            "Please fill your name, a 10-digit phone number, bill number and amount.";
        return;
    }

    claimMsg.textContent = "";

    const board = document.getElementById("cl-board").checked ? "Yes" : "No";

    const text =
        "*REWARD CLAIM*\n\n" +
        "Name: " + name + "\n" +
        "Phone: " + phone + "\n" +
        "Bill No: " + bill + "\n" +
        "Amount: " + amount + "\n" +
        "Show my name on rewards board (Yes/No): " + board;

    window.open(
        "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text),
        "_blank",
        "noopener"
    );
});

/* ---------- rewards board ---------- */

onValueCached(
    ref(db, "loyaltyBoard"),
    (snapshot) => {
        const list = Object.values(snapshot.val() || {})
            .filter((item) => item && item.name)
            .sort((a, b) =>
                (b.ready === true) - (a.ready === true) ||
                (Number(b.count) || 0) - (Number(a.count) || 0)
            );

        if (!list.length) {
            boardSection.hidden = true;
            return;
        }

        boardEl.innerHTML = "";

        list.slice(0, 20).forEach((item, index) => {
            const row = document.createElement("div");
            row.className = "rw-line";

            const rank = document.createElement("span");
            rank.className = "rw-rank";
            rank.textContent = String(index + 1);

            const name = document.createElement("b");
            name.textContent = item.name;

            const mini = document.createElement("span");
            mini.className = "rw-mini";

            const required = Number(settings.required) || 5;
            const count = Math.min(Number(item.count) || 0, required);

            for (let i = 0; i < required; i++) {
                const dot = document.createElement("i");
                if (i < count) dot.className = "on";
                mini.appendChild(dot);
            }

            const gift = document.createElement("i");
            gift.className = "gift";
            mini.appendChild(gift);

            row.append(rank, name, mini);

            if (item.ready) {
                const tag = document.createElement("span");
                tag.className = "rw-tag";
                tag.textContent = "FREE NEXT";
                row.appendChild(tag);
            }

            boardEl.appendChild(row);
        });

        boardSection.hidden = false;
    },
    (error) => console.warn("Rewards board:", error)
);
