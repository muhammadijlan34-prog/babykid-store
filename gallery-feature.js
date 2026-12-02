import { db } from "./firebase.js";
import { onValueCached } from "./fast-data.js";
import { optimizeImage } from "./img-utils.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const image = document.getElementById("gallery-feature-img");
const countLabel = document.getElementById("gallery-feature-count");

if (image) {
    onValueCached(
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

            const strip = document.getElementById("gallery-strip");
            const track = document.getElementById("gallery-strip-track");

            if (strip && track && items.length >= 3) {
                track.innerHTML = "";

                items.slice(0, 8).forEach((item) => {
                    const link = document.createElement("a");
                    link.href = "gallery.html";
                    link.className = "gs-item";

                    const thumb = document.createElement("img");
                    thumb.src = optimizeImage(item.image, 300);
                    thumb.alt = item.title || "Baby Kid customer photo";
                    thumb.loading = "lazy";

                    link.appendChild(thumb);
                    track.appendChild(link);
                });

                const more = document.createElement("a");
                more.href = "gallery.html";
                more.className = "gs-more";
                more.innerHTML = "<span>See all</span><b>→</b>";
                track.appendChild(more);

                strip.hidden = false;
            }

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
