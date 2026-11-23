import { db } from "./firebase.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

onValue(
    ref(db, "settings/banner"),
    (snapshot) => {
        const data = snapshot.val();
        const old = document.getElementById("offer-banner");

        if (old) old.remove();

        if (!data || data.active !== true || !data.text) {
            return;
        }

        let dismissed = null;

        try {
            dismissed = sessionStorage.getItem("bk-banner-dismissed");
        } catch (error) { /* ignore */ }

        if (dismissed === data.text) {
            return;
        }

        const bar = document.createElement("div");
        bar.id = "offer-banner";
        bar.className = "offer-banner";

        const text = document.createElement("span");
        text.textContent = data.text;

        const close = document.createElement("button");
        close.type = "button";
        close.setAttribute("aria-label", "Close offer banner");
        close.textContent = "×";

        close.addEventListener("click", () => {
            try {
                sessionStorage.setItem("bk-banner-dismissed", data.text);
            } catch (error) { /* ignore */ }
            bar.remove();
        });

        bar.append(text, close);

        const content = document.getElementById("main-content");
        (content || document.body).prepend(bar);
    },
    (error) => console.warn("Banner error:", error)
);
