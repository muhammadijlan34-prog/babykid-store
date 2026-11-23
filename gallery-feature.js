import { db } from "./firebase.js";
import { optimizeImage } from "./img-utils.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const image = document.getElementById("gallery-feature-img");
const countLabel = document.getElementById("gallery-feature-count");

if (image) {
    onValue(
        ref(db, "gallery"),
        (snapshot) => {
            const data = snapshot.val();

            const items = Object.values(data || {})
                .filter((item) =>
                    item &&
                    typeof item.image === "string" &&
                    item.image.trim() !== ""
                )
                .sort((a, b) =>
                    (Number(b.createdAt) || 0) -
                    (Number(a.createdAt) || 0)
                );

            if (items.length === 0) {
                return;
            }

            // The photo chosen in the admin panel, otherwise the newest one.
            const chosen =
                items.find((item) => item.featured === true) ||
                items[0];

            image.src = optimizeImage(chosen.image, 900);

            if (countLabel) {
                countLabel.textContent =
                    items.length + (items.length === 1 ? " photo" : " photos");
                countLabel.hidden = false;
            }
        },
        (error) => {
            console.error("Gallery feature error:", error);
        }
    );
}
