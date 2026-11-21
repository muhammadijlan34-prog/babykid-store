
import { db } from "./firebase.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const galleryGrid = document.getElementById("gallery-grid");

// Use the lightbox already present in gallery.html
const lightbox = document.getElementById("gallery-lightbox");
const lightboxImage = document.getElementById("gallery-lightbox-image");
const closeButton = document.getElementById("gallery-lightbox-close");

// Close lightbox
function closeLightbox() {
    if (lightbox) {
        lightbox.classList.remove("visible");
    }

    if (lightboxImage) {
        lightboxImage.src = "";
    }
}

closeButton?.addEventListener("click", closeLightbox);

lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) {
        closeLightbox();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeLightbox();
    }
});

// Show message
function showMessage(message) {
    galleryGrid.replaceChildren();

    const messageElement = document.createElement("p");
    messageElement.className = "gallery-message";
    messageElement.textContent = message;

    galleryGrid.appendChild(messageElement);
}

// Create gallery card
function createGalleryCard(item) {
    const card = document.createElement("article");
    card.className = "gallery-card";

    // Photo
    const image = document.createElement("img");

    image.className = "gallery-card-image";
    image.src = item.image;
    image.alt = item.title || "Baby Kid Gallery Photo";
    image.loading = "lazy";

    image.addEventListener("error", () => {
        console.error("Gallery image failed to load:", item.image);
    });

    image.addEventListener("click", () => {
        if (lightbox && lightboxImage) {
            lightboxImage.src = item.image;
            lightbox.classList.add("visible");
        }
    });

    card.appendChild(image);

    // Optional details
    const hasDetails =
        item.title ||
        item.description ||
        item.rating ||
        item.event ||
        item.category;

    if (hasDetails) {
        const content = document.createElement("div");
        content.className = "gallery-card-content";

        if (item.title) {
            const title = document.createElement("h3");
            title.textContent = item.title;
            content.appendChild(title);
        }

        if (item.description) {
            const description = document.createElement("p");
            description.textContent = item.description;
            content.appendChild(description);
        }

        if (item.rating !== null && item.rating !== undefined && item.rating !== "") {
            const ratingValue = Number(item.rating);

            if (Number.isFinite(ratingValue)) {
                const rating = document.createElement("p");
                const safeRating = Math.max(0, Math.min(5, Math.round(ratingValue)));

                rating.textContent =
                    "★".repeat(safeRating) +
                    "☆".repeat(5 - safeRating);

                content.appendChild(rating);
            }
        }

        const meta = document.createElement("div");
        meta.className = "gallery-card-meta";

        if (item.event) {
            const event = document.createElement("span");
            event.textContent = item.event;
            meta.appendChild(event);
        }

        if (item.category) {
            const category = document.createElement("span");
            category.textContent = item.category;
            meta.appendChild(category);
        }

        if (meta.children.length > 0) {
            content.appendChild(meta);
        }

        card.appendChild(content);
    }

    return card;
}

// Load photos from Firebase
if (!galleryGrid) {
    console.error("Gallery grid not found in gallery.html");
} else {
    const galleryRef = ref(db, "gallery");

    showMessage("Loading gallery photos...");

    onValue(
        galleryRef,
        (snapshot) => {
            const data = snapshot.val();

            if (!data) {
                showMessage("Gallery photos will appear here soon.");
                return;
            }

            const galleryItems = Object.entries(data)
                .filter(([id, item]) =>
                    item && typeof item.image === "string" && item.image.trim()
                )
                .map(([id, item]) => ({
                    id,
                    ...item
                }))
                .sort((a, b) =>
                    (Number(b.createdAt) || 0) -
                    (Number(a.createdAt) || 0)
                );

            galleryGrid.replaceChildren();

            if (galleryItems.length === 0) {
                showMessage("Gallery photos will appear here soon.");
                return;
            }

            galleryItems.forEach((item) => {
                galleryGrid.appendChild(createGalleryCard(item));
            });

            console.log("Gallery photos loaded:", galleryItems.length);
        },
        (error) => {
            console.error("Firebase Gallery error:", error);

            showMessage(
                "Unable to load gallery photos. Please try again later."
            );
        }
    );
}
