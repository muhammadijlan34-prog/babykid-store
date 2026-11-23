import { db } from "./firebase.js";

import {
    ref,
    get,
    set
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const textInput = document.getElementById("banner-text");
const activeInput = document.getElementById("banner-active");
const saveBtn = document.getElementById("banner-save");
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

saveBtn?.addEventListener("click", async () => {
    const text = textInput.value.trim();

    if (activeInput.checked && !text) {
        statusEl.textContent = "Please write the banner text first.";
        return;
    }

    saveBtn.disabled = true;
    statusEl.textContent = "Saving...";

    try {
        await set(ref(db, "settings/banner"), {
            text,
            active: activeInput.checked,
            updatedAt: Date.now()
        });

        statusEl.textContent = activeInput.checked
            ? "Saved. The banner is live."
            : "Saved. The banner is hidden.";
    } catch (error) {
        console.error(error);
        statusEl.textContent =
            "Could not save. Check the Firebase rules for \"settings\".";
    } finally {
        saveBtn.disabled = false;
    }
});

if (textInput) {
    loadBanner();
}
