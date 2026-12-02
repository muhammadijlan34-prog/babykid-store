
import { db } from "./firebase.js";
import { onValueCached } from "./fast-data.js";
import { optimizeImage } from "./img-utils.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const galleryGrid = document.getElementById("gallery-grid");

const lightbox = document.getElementById("gallery-lightbox");
const lightboxImage = document.getElementById("gallery-lightbox-image");
const lightboxClose = document.getElementById("gallery-lightbox-close");

// Check required HTML elements
if (!galleryGrid) {
    console.error("Gallery grid not found.");
}

if (!lightbox || !lightboxImage || !lightboxClose) {
    console.error("Gallery lightbox elements not found.");
}

// Close Lightbox
function closeLightbox() {
    if (!lightbox || !lightboxImage) return;

    lightbox.classList.remove("visible");
    lightboxImage.src = "";
}

// Close button
if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
}

// Close when clicking outside the image
if (lightbox) {
    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });
}

// Close with Escape key
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeLightbox();
    }
});

// Create Gallery Card
function createGalleryCard(item) {
    const card = document.createElement("article");
    card.className = "gallery-card";

    const image = document.createElement("img");

    image.className = "gallery-card-image";
    image.src = optimizeImage(item.image, 700);
    image.alt = item.title || "Baby Kid Gallery";
    image.loading = "lazy";

    image.addEventListener("click", () => {
        if (!lightbox || !lightboxImage) return;

        lightboxImage.src = optimizeImage(item.image, 1600);
        lightbox.classList.add("visible");
    });

    image.addEventListener("error", () => {
        console.error("Gallery image failed to load:", item.image);
    });

    card.appendChild(image);

    const hasDetails =
        item.title ||
        item.description ||
        item.rating ||
        item.event ||
        item.category;

    if (hasDetails) {
        const details = document.createElement("div");
        details.className = "gallery-card-content";

        if (item.title) {
            const title = document.createElement("h3");
            title.textContent = item.title;
            details.appendChild(title);
        }

        if (item.description) {
            const description = document.createElement("p");
            description.textContent = item.description;
            details.appendChild(description);
        }

        if (item.rating) {
            const rating = document.createElement("p");

            const numericRating = Math.max(
                0,
                Math.min(5, Number(item.rating))
            );

            if (Number.isFinite(numericRating)) {
                const roundedRating = Math.round(numericRating);

                rating.textContent =
                    "★".repeat(roundedRating) +
                    "☆".repeat(5 - roundedRating);

                details.appendChild(rating);
            }
        }

        const metaItems = [];

        if (item.event) {
            metaItems.push(item.event);
        }

        if (item.category) {
            metaItems.push(item.category);
        }

        if (metaItems.length > 0) {
            const meta = document.createElement("div");
            meta.className = "gallery-card-meta";

            metaItems.forEach((value) => {
                const tag = document.createElement("span");
                tag.textContent = value;
                meta.appendChild(tag);
            });

            details.appendChild(meta);
        }

        card.appendChild(details);
    }

    return card;
}

// Show Gallery Message
function showGalleryMessage(message) {
    galleryGrid.replaceChildren();

    const paragraph = document.createElement("p");
    paragraph.className = "gallery-message";
    paragraph.textContent = message;

    galleryGrid.appendChild(paragraph);
}

// Load Gallery from Firebase
if (galleryGrid) {
    const galleryRef = ref(db, "gallery");

    onValueCached(
        galleryRef,
        (snapshot) => {
            const data = snapshot.val();

            galleryGrid.replaceChildren();

            if (!data) {
                showGalleryMessage(
                    "Gallery photos will appear here soon."
                );
                return;
            }

            const galleryItems = Object.entries(data)
                .map(([id, item]) => ({
                    id,
                    ...item
                }))
                .filter((item) => {
                    return (
                        item &&
                        typeof item.image === "string" &&
                        item.image.trim() !== ""
                    );
                })
                .sort((a, b) => {
                    return (
                        (Number(b.createdAt) || 0) -
                        (Number(a.createdAt) || 0)
                    );
                });

            const limit = Number(galleryGrid.dataset.limit) || 0;

            if (limit > 0) {
                galleryItems.splice(limit);
            }

            if (galleryItems.length === 0) {
                showGalleryMessage(
                    "Gallery photos will appear here soon."
                );
                return;
            }

            galleryItems.forEach((item) => {
                const card = createGalleryCard(item);
                galleryGrid.appendChild(card);
            });
        },
        (error) => {
            console.error("Gallery loading error:", error);

            showGalleryMessage(
                "Unable to load gallery photos. Please try again later."
            );
        }
    );
}
