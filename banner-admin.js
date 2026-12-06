import { db } from "./firebase.js";

import {
    ref,
    get,
    set,
    remove
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const textInput = document.getElementById("banner-text");
const activeInput = document.getElementById("banner-active");
const saveBtn = document.getElementById("banner-save");
const deleteBtn = document.getElementById("banner-delete");
const statusEl = document.getElementById("banner-status");

async function loadBanner() {
    try {
        const snapshot = await get(ref(db, "settings/banner"));

        if (snapshot.exists()) {
            const data = snapshot.val();
            textInput.value = data.text || "";
            activeInput.checked = data.active === true;
        }
    } catch (error) {
        console.warn("Banner load error:", error);
    }
}

/* a write that never gets an answer (no internet, blocked rules) must not hang forever */
function withTimeout(promise, ms) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), ms)
        )
    ]);
}

function explain(error) {
    if (error && error.message === "timeout") {
        return "No answer from the server. Check the internet connection, and that the Firebase rules include \"settings\" and are published.";
    }

    if (error && /permission/i.test(error.message || "")) {
        return "Not allowed. Check that the Firebase rules include \"settings\" and are published, and that you are logged in with an admin account.";
    }

    return "Could not save: " + (error && error.message ? error.message : error);
}

saveBtn?.addEventListener("click", async () => {
    const text = textInput.value.trim();

    if (activeInput.checked && !text) {
        statusEl.style.color = "#d93f3f";
        statusEl.textContent = "Please write the banner text first.";
        return;
    }

    saveBtn.disabled = true;
    statusEl.style.color = "#777";
    statusEl.textContent = "Saving...";

    try {
        await withTimeout(
            set(ref(db, "settings/banner"), {
                text,
                active: activeInput.checked,
                updatedAt: Date.now()
            }),
            10000
        );

        statusEl.style.color = "#128c4a";
        statusEl.textContent = activeInput.checked
            ? "Saved. The banner is live."
            : "Saved. The banner is hidden.";
    } catch (error) {
        console.error(error);
        statusEl.style.color = "#d93f3f";
        statusEl.textContent = explain(error);
    } finally {
        saveBtn.disabled = false;
    }
});

deleteBtn?.addEventListener("click", async () => {
    if (!window.confirm("Delete the offer banner? It will disappear from the website.")) {
        return;
    }

    deleteBtn.disabled = true;
    statusEl.style.color = "#777";
    statusEl.textContent = "Deleting...";

    try {
        await withTimeout(remove(ref(db, "settings/banner")), 10000);

        textInput.value = "";
        activeInput.checked = false;

        statusEl.style.color = "#128c4a";
        statusEl.textContent = "Banner deleted.";
    } catch (error) {
        console.error(error);
        statusEl.style.color = "#d93f3f";
        statusEl.textContent = explain(error);
    } finally {
        deleteBtn.disabled = false;
    }
});

if (textInput) {
    loadBanner();
}
