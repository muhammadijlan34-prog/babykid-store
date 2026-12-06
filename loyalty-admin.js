import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
    ref,
    onValue,
    update,
    push,
    set
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

import {
    LOYALTY_DEFAULTS,
    cleanPhone,
    nameKey,
    boardName
} from "./loyalty-utils.js";

/* NOTE: customer data is private, so it is NOT cached on the phone. */

let settings = { ...LOYALTY_DEFAULTS };
let customers = {};
let filter = "all";
let term = "";
let started = false;

const $ = (id) => document.getElementById(id);

const listEl = $("list");

const esc = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const CHECK =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';

/* ---------- login check ---------- */

onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    if (started) return;
    started = true;
    start();
});

/* ---------- data ---------- */

function start() {
    onValue(
        ref(db, "settings/loyalty"),
        (snapshot) => {
            settings = { ...LOYALTY_DEFAULTS, ...(snapshot.val() || {}) };
            fillSettings();
            render();
        },
        (error) => console.warn("Loyalty settings:", error)
    );

    onValue(
        ref(db, "loyalty/customers"),
        (snapshot) => {
            customers = snapshot.val() || {};
            render();
        },
        (error) => {
            console.error(error);
            listEl.innerHTML =
                '<p class="empty">Could not load customers. Check that the Firebase rules include "loyalty".</p>';
        }
    );
}

function people() {
    const out = [];

    Object.keys(customers).forEach((phone) => {
        Object.keys(customers[phone] || {}).forEach((key) => {
            out.push({ ...customers[phone][key], phone, key });
        });
    });

    return out;
}

function requiredCount() {
    return Number(settings.required) || 5;
}

/* counted purchases since the last redeem, inside the validity period */
function effective(rec) {
    const months = Number(settings.validityMonths) || 0;
    const since = Math.max(
        Number(rec.lastRedeemedAt) || 0,
        months > 0 ? Date.now() - months * 30.44 * 86400000 : 0
    );

    return Object.values(rec.purchases || {}).filter(
        (p) => p && p.counted && Number(p.ts) > since
    ).length;
}

/* what the public website is allowed to see */
function mirror(updates, phone, key, rec) {
    const eff = effective(rec);
    const count = Math.min(eff, requiredCount());
    const ready = eff >= requiredCount();

    updates["loyaltyPublic/" + phone + "/" + key] = {
        count,
        ready,
        redeemed: Number(rec.redeemedCount) || 0,
        updatedAt: Date.now()
    };

    if (rec.boardId) {
        updates["loyaltyBoard/" + rec.boardId] = rec.board
            ? { name: boardName(rec.name), count, ready }
            : null;
    }
}

/* ---------- list ---------- */

function render() {
    let items = people();

    const q = term.trim().toLowerCase();

    if (q) {
        items = items.filter(
            (p) =>
                String(p.name || "").toLowerCase().includes(q) ||
                String(p.phone || "").includes(q)
        );
    }

    if (filter === "ready") {
        items = items.filter((p) => effective(p) >= requiredCount());
    } else if (filter === "redeemed") {
        items = items.filter((p) => (Number(p.redeemedCount) || 0) > 0);
    }

    items.sort((a, b) => {
        const ra = effective(a) >= requiredCount();
        const rb = effective(b) >= requiredCount();

        return (
            (rb - ra) ||
            (effective(b) - effective(a)) ||
            ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
        );
    });

    if (!items.length) {
        listEl.innerHTML =
            '<p class="empty">' +
            (people().length
                ? "No customers match."
                : "No customers yet. Tap + to add the first purchase.") +
            "</p>";
        return;
    }

    listEl.innerHTML = items.map(cardHtml).join("");
}

function notifyLink(p, eff) {
    const first = String(p.name || "").trim().split(/\s+/)[0] || "there";
    const req = requiredCount();
    const left = Math.max(req - eff, 0);
    const site = new URL("rewards.html", window.location.href).href;

    const text =
        eff >= req
            ? "Hi " + first + ", thank you for shopping at Baby Kid! Your next purchase is free, up to Rs." +
              settings.publicValue + ". Check your rewards: " + site
            : "Hi " + first + ", thank you for shopping at Baby Kid! You have " + eff + " of " + req +
              " purchases. " + left + " more and your next purchase is free (up to Rs." +
              settings.publicValue + "). Check your rewards: " + site;

    return "https://wa.me/91" + p.phone + "?text=" + encodeURIComponent(text);
}

function cardHtml(p) {
    const eff = effective(p);
    const req = requiredCount();
    const ready = eff >= req;
    const shown = Math.min(eff, req);

    let dots = "";

    for (let i = 0; i < req; i++) {
        dots += i < shown
            ? '<span class="dot on">' + CHECK + "</span>"
            : '<span class="dot"></span>';
    }

    dots += '<span class="dot gift">★</span>';

    const purchases = Object.entries(p.purchases || {})
        .sort((a, b) => (Number(b[1].ts) || 0) - (Number(a[1].ts) || 0));

    const history = purchases.map(([id, x]) =>
        '<div class="hrow"><span>Bill ' + esc(x.bill) + " · ₹" + esc(x.amount) +
        (x.counted ? "" : ' <b class="no">not counted</b>') +
        "</span><em>" + new Date(Number(x.ts) || 0).toLocaleDateString("en-IN") +
        '</em><button type="button" data-act="del" data-id="' + esc(id) +
        '" aria-label="Delete this purchase">×</button></div>'
    ).join("");

    return (
        '<div class="cust ' + (ready ? "ready" : "") + '" data-p="' + esc(p.phone) + '" data-k="' + esc(p.key) + '">' +
        '<div class="ch"><span class="av">' + esc(String(p.name || "?").charAt(0).toUpperCase()) +
        "</span><div><b>" + esc(p.name) + "</b><span>" + esc(p.phone) + "</span></div>" +
        (ready ? '<span class="tagr">FREE NEXT</span>' : "") +
        '<button type="button" class="kebab" data-act="menu" aria-label="More options" aria-haspopup="true">⋮</button>' +
        '<div class="kmenu" hidden><button type="button" data-act="delete">Delete customer</button></div>' +
        "</div>" +
        '<div class="dots">' + dots + "<small>" + shown + "/" + req + " purchases</small></div>" +
        (ready
            ? '<div class="ready-note">Staff may allow up to ₹' + esc(settings.staffValue) + "</div>"
            : "") +
        '<div class="acts">' +
        '<button type="button" class="btn sm" data-act="add">+ Add purchase</button>' +
        '<a class="btn sm g" target="_blank" rel="noopener" href="' + esc(notifyLink(p, eff)) + '">Notify</a>' +
        (ready ? '<button type="button" class="btn sm p" data-act="redeem">Redeem</button>' : "") +
        "</div>" +
        '<div class="board"><span>Show name on rewards board</span>' +
        '<span class="tg ' + (p.board ? "on" : "") + '" data-act="board" role="switch" aria-checked="' + (p.board ? "true" : "false") + '" tabindex="0"></span></div>' +
        '<button type="button" class="link" data-act="hist">History (' + purchases.length + ")</button>" +
        '<div class="hist" hidden>' + (history || '<p class="empty" style="padding:8px">No purchases.</p>') + "</div>" +
        "</div>"
    );
}

/* ---------- actions on a customer card ---------- */

listEl.addEventListener("click", async (event) => {
    const el = event.target.closest("[data-act]");
    const card = event.target.closest(".cust");

    if (!el || !card) return;

    const phone = card.dataset.p;
    const key = card.dataset.k;
    const rec = customers[phone] && customers[phone][key];

    if (!rec) return;

    const act = el.dataset.act;

    if (act === "menu") {
        const menu = card.querySelector(".kmenu");
        const wasHidden = menu.hidden;

        document.querySelectorAll(".kmenu").forEach((m) => { m.hidden = true; });
        menu.hidden = !wasHidden;
        return;
    }

    if (act === "hist") {
        const box = card.querySelector(".hist");
        box.hidden = !box.hidden;
        return;
    }

    if (act === "add") {
        openAdd();
        $("f-name").value = rec.name || "";
        $("f-phone").value = phone;
        $("f-board").checked = rec.board === true;
        $("f-bill").value = "";
        $("f-amount").value = "";
        $("f-bill").focus();
        return;
    }

    const updates = {};
    const base = "loyalty/customers/" + phone + "/" + key;

    try {
        if (act === "board") {
            const next = !rec.board;
            const boardId = rec.boardId || push(ref(db, "loyaltyBoard")).key;
            const merged = { ...rec, board: next, boardId };

            updates[base + "/board"] = next;
            updates[base + "/boardId"] = boardId;
            mirror(updates, phone, key, merged);
        }

        if (act === "redeem") {
            const ok = window.confirm(
                "Give the free item to " + rec.name + "?\n" +
                "Staff may allow up to ₹" + settings.staffValue + ".\n" +
                "This resets their progress."
            );

            if (!ok) return;

            const merged = {
                ...rec,
                lastRedeemedAt: Date.now(),
                redeemedCount: (Number(rec.redeemedCount) || 0) + 1
            };

            updates[base + "/lastRedeemedAt"] = merged.lastRedeemedAt;
            updates[base + "/redeemedCount"] = merged.redeemedCount;
            mirror(updates, phone, key, merged);
        }

        if (act === "delete") {
            const ok = window.confirm(
                "Delete " + rec.name + " (" + phone + ") and all their purchases?\n" +
                "This cannot be undone."
            );

            if (!ok) return;

            updates[base] = null;
            updates["loyaltyPublic/" + phone + "/" + key] = null;
            if (rec.boardId) updates["loyaltyBoard/" + rec.boardId] = null;
        }

        if (act === "del") {
            if (!window.confirm("Delete this purchase?")) return;

            const id = el.dataset.id;
            const purchases = { ...(rec.purchases || {}) };
            delete purchases[id];

            updates[base + "/purchases/" + id] = null;
            mirror(updates, phone, key, { ...rec, purchases });
        }

        if (Object.keys(updates).length) {
            await update(ref(db), updates);
        }

    } catch (error) {
        console.error(error);
        window.alert("Could not save: " + error.message);
    }
});

/* tapping anywhere else closes an open three-dot menu */
document.addEventListener("click", (event) => {
    if (!event.target.closest(".kebab") && !event.target.closest(".kmenu")) {
        document.querySelectorAll(".kmenu").forEach((m) => { m.hidden = true; });
    }
});

/* ---------- search + filters ---------- */

$("q").addEventListener("input", (event) => {
    term = event.target.value;
    render();
});

$("filters").addEventListener("click", (event) => {
    const pill = event.target.closest("[data-f]");
    if (!pill) return;

    filter = pill.dataset.f;

    document.querySelectorAll("#filters .pill").forEach((el) => {
        el.classList.toggle("on", el === pill);
    });

    render();
});

/* ---------- add / approve ---------- */

function openAdd() {
    $("add-box").hidden = false;
    $("add-box").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("open-add").addEventListener("click", openAdd);

$("paste-btn").addEventListener("click", async () => {
    try {
        $("paste-text").value = await navigator.clipboard.readText();
        parseClaim();
    } catch (error) {
        $("add-msg").className = "msg err";
        $("add-msg").textContent =
            "Your phone did not allow pasting. Press and hold in the box above and choose Paste.";
    }
});

$("parse-btn").addEventListener("click", parseClaim);
$("paste-text").addEventListener("paste", () => setTimeout(parseClaim, 50));

function pick(text, pattern) {
    const match = text.match(pattern);
    return match ? match[1].trim() : "";
}

function parseClaim() {
    const text = $("paste-text").value;

    if (!text.trim()) return;

    $("f-name").value = pick(text, /^\s*Name\s*[:\-]\s*(.*)$/im);
    $("f-phone").value = pick(text, /^\s*Phone\s*[:\-]\s*(.*)$/im);
    $("f-bill").value = pick(text, /^\s*Bill\s*No\.?\s*[:\-]\s*(.*)$/im);
    $("f-amount").value = pick(text, /^\s*Amount\s*[:\-]\s*(.*)$/im).replace(/[^\d.]/g, "");

    const boardLine = pick(text, /^\s*Show my name[^\n:]*:\s*(.*)$/im);
    $("f-board").checked = /^y/i.test(boardLine);

    $("add-msg").className = "msg";
    $("add-msg").textContent = "Check the details against the bill book, then approve.";
}

function flag(id, bad) {
    $(id).classList.toggle("bad", bad);
    return bad;
}

$("approve-btn").addEventListener("click", async () => {
    const msg = $("add-msg");
    msg.className = "msg err";

    const name = $("f-name").value.trim();
    const phone = cleanPhone($("f-phone").value);
    const bill = $("f-bill").value.trim();
    const amount = Number($("f-amount").value);

    const bad = [
        flag("f-name", !name),
        flag("f-phone", !phone),
        flag("f-bill", !bill),
        flag("f-amount", !(amount > 0))
    ].some(Boolean);

    if (bad) {
        msg.textContent = "Name, a 10-digit phone, bill number and amount are all needed.";
        return;
    }

    /* same bill number added before? */
    const dup = people().find((p) =>
        Object.values(p.purchases || {}).some(
            (x) => String(x.bill).trim().toLowerCase() === bill.toLowerCase()
        )
    );

    if (dup && !window.confirm(
        "Bill " + bill + " was already added for " + dup.name + ".\nAdd it again?"
    )) {
        return;
    }

    const newborn = $("f-newborn").checked;
    const belowMin = amount < (Number(settings.minBill) || 0);
    const counted = !newborn && !belowMin;

    if (!counted && !window.confirm(
        (newborn
            ? "This bill is newborn items only."
            : "This bill is below ₹" + settings.minBill + ".") +
        "\nIt will be saved but will NOT count. Continue?"
    )) {
        return;
    }

    const key = nameKey(name);
    const rec = (customers[phone] && customers[phone][key]) || null;
    const base = "loyalty/customers/" + phone + "/" + key;
    const purchaseId = push(ref(db, base + "/purchases")).key;

    const purchase = {
        bill,
        amount,
        ts: Date.now(),
        counted,
        newborn
    };

    const wantsBoard = $("f-board").checked;
    const boardId =
        (rec && rec.boardId) || (wantsBoard ? push(ref(db, "loyaltyBoard")).key : "");

    const merged = {
        ...(rec || {}),
        name: (rec && rec.name) || name,
        phone,
        board: wantsBoard,
        boardId,
        purchases: { ...((rec && rec.purchases) || {}), [purchaseId]: purchase }
    };

    const updates = {};

    updates[base + "/name"] = merged.name;
    updates[base + "/phone"] = phone;
    updates[base + "/board"] = wantsBoard;
    updates[base + "/updatedAt"] = Date.now();
    if (boardId) updates[base + "/boardId"] = boardId;
    if (!rec) updates[base + "/createdAt"] = Date.now();
    updates[base + "/purchases/" + purchaseId] = purchase;

    mirror(updates, phone, key, merged);

    $("approve-btn").disabled = true;
    msg.className = "msg";
    msg.textContent = "Saving...";

    try {
        await update(ref(db), updates);

        const eff = Math.min(effective(merged), requiredCount());

        msg.className = "msg ok";
        msg.textContent =
            "Added. " + merged.name + " is now at " + eff + "/" + requiredCount() +
            (counted ? "." : " (this bill did not count).");

        ["f-name", "f-phone", "f-bill", "f-amount", "paste-text"].forEach((id) => {
            $(id).value = "";
        });
        $("f-newborn").checked = false;
        $("f-board").checked = false;

    } catch (error) {
        console.error(error);
        msg.className = "msg err";
        msg.textContent =
            "Could not save. Check that the Firebase rules include \"loyalty\". (" + error.message + ")";
    } finally {
        $("approve-btn").disabled = false;
    }
});

/* ---------- settings ---------- */

function fillSettings() {
    const active = document.activeElement;
    const map = {
        "s-required": settings.required,
        "s-min": settings.minBill,
        "s-public": settings.publicValue,
        "s-staff": settings.staffValue,
        "s-valid": settings.validityMonths
    };

    Object.keys(map).forEach((id) => {
        if (active !== $(id)) $(id).value = map[id];
    });
}

$("s-save").addEventListener("click", async () => {
    const msg = $("s-msg");
    msg.className = "msg err";

    const next = {
        required: Math.round(Number($("s-required").value)),
        minBill: Math.round(Number($("s-min").value)),
        publicValue: Math.round(Number($("s-public").value)),
        staffValue: Math.round(Number($("s-staff").value)),
        validityMonths: Math.round(Number($("s-valid").value))
    };

    if (!(next.required >= 1 && next.required <= 12) ||
        next.minBill < 0 || next.publicValue < 0 ||
        next.staffValue < next.publicValue || next.validityMonths < 0) {
        msg.textContent =
            "Check the numbers: purchases needed 1 to 12, and the staff limit cannot be lower than the value shown on the site.";
        return;
    }

    try {
        await set(ref(db, "settings/loyalty"), next);

        settings = { ...LOYALTY_DEFAULTS, ...next };

        /* everyone's public progress depends on these numbers */
        const updates = {};

        people().forEach((p) => mirror(updates, p.phone, p.key, p));

        if (Object.keys(updates).length) {
            await update(ref(db), updates);
        }

        msg.className = "msg ok";
        msg.textContent = "Saved. The website now uses these numbers.";

    } catch (error) {
        console.error(error);
        msg.textContent = "Could not save: " + error.message;
    }
});
