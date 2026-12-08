
/* ==========================================
   BABY KID - CUSTOMER PRODUCTS
   File: products.js
   Firebase Realtime Database
   ========================================== */

import { db } from "./firebase.js";
import { onValueCached } from "./fast-data.js";
import { optimizeImage } from "./img-utils.js";

import {
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";


/* ==========================================
   PRODUCTS CONTAINER
   ========================================== */

const productsContainer =
    document.getElementById("product-grid");

if (productsContainer) {
    loadProducts();
} else {
    console.error("Product grid not found: #product-grid");
}


/* ==========================================
   NORMALIZE MAIN CATEGORY
   Supports new and older product records.
   ========================================== */

function normalizeCategory(category) {
    const value = String(category || "")
        .trim()
        .toLowerCase()
        .replace(/[_\s]+/g, "-");

    if (
        ["boys", "boy", "boyswear", "boys-wear"].includes(value)
    ) {
        return "boys";
    }

    if (
        ["girls", "girl", "girlswear", "girls-wear"].includes(value)
    ) {
        return "girls";
    }

    if (
        [
            "newborn",
            "new-born",
            "newborn-boys",
            "newborn-girls",
            "new-born-boys",
            "new-born-girls",
            "baby",
            "baby-collection"
        ].includes(value)
    ) {
        return "newborn";
    }

    if (
        ["accessories", "accessory"].includes(value)
    ) {
        return "accessories";
    }

    return value;
}


/* ==========================================
   NEWBORN SUBCATEGORY
   Supports older records too.
   ========================================== */

function getNewbornSubcategory(product) {
    const savedSubcategory = String(
        product.subcategory || ""
    )
        .trim()
        .toLowerCase()
        .replace(/[_\s]+/g, "-");

    const oldCategory = String(
        product.category || ""
    )
        .trim()
        .toLowerCase()
        .replace(/[_\s]+/g, "-");

    const value = savedSubcategory || oldCategory;

    if (
        ["newborn-boys", "new-born-boys"].includes(value)
    ) {
        return "newborn-boys";
    }

    if (
        ["newborn-girls", "new-born-girls"].includes(value)
    ) {
        return "newborn-girls";
    }

    return "";
}


function getCategoryLabel(category, subcategory) {
    if (category === "newborn") {
        if (subcategory === "newborn-boys") {
            return "New Born • Boys";
        }

        if (subcategory === "newborn-girls") {
            return "New Born • Girls";
        }

        return "New Born";
    }

    const labels = {
        boys: "Boys",
        girls: "Girls",
        accessories: "Accessories"
    };

    return labels[category] || category;
}


/* ==========================================
   LOAD PRODUCTS FROM FIREBASE
   ========================================== */

function loadProducts() {
    productsContainer.innerHTML = Array.from({ length: 8 })
        .map(() => `
            <div class="product-card skeleton-card" aria-hidden="true">
                <div class="skeleton-img"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line short"></div>
            </div>
        `).join("");

    onValueCached(
        ref(db, "products"),

        (snapshot) => {
            productsContainer.innerHTML = "";

            if (!snapshot.exists()) {
                productsContainer.innerHTML = `
                    <p class="empty-message">
                        No products available right now.
                    </p>
                `;

                document.dispatchEvent(
                    new CustomEvent("productsLoaded")
                );

                return;
            }

            const products = snapshot.val();

            Object.entries(products).forEach(([id, product]) => {
                if (!product || typeof product !== "object") {
                    return;
                }

                const card = document.createElement("article");
                card.className = "product-card";

                /* remember this product so its page can open instantly */
                card.addEventListener("click", () => {
                    try {
                        localStorage.setItem(
                            "bk-product:" + id,
                            JSON.stringify(product)
                        );
                    } catch (error) { /* storage full or blocked */ }
                });

                const category = normalizeCategory(
                    product.category
                );

                const subcategory = getNewbornSubcategory(
                    product
                );

                const categoryLabel = getCategoryLabel(
                    category,
                    subcategory
                );

                const name = String(
                    product.name || "Baby Kid Product"
                );

                const price = Number(product.price) || 0;
                const oldPrice = Number(product.oldPrice) || 0;
                const badge = String(product.badge || "");
                const soldOut = product.soldOut === true;
                const percentOff =
                    oldPrice > price
                        ? Math.round(((oldPrice - price) / oldPrice) * 100)
                        : 0;

                let images = [];

                if (
                    Array.isArray(product.images) &&
                    product.images.length
                ) {
                    images = product.images.filter(
                        image => typeof image === "string" && image
                    );
                }

                if (images.length === 0 && product.image) {
                    images = [product.image];
                }

                const image = optimizeImage(images[0], 600) || "assets/logo-web.png";

                /* Data attributes used by script.js filters */
                card.dataset.productId = id;
                card.dataset.productName = name;
                card.dataset.category = category;
                card.dataset.subcategory = subcategory;
                card.dataset.price = String(price);

                card.innerHTML = `
                    <a
                        href="product.html?id=${encodeURIComponent(id)}"
                        class="product-card-link"
                    >
                        <div class="product-image-wrap${soldOut ? " is-soldout" : ""}">
                            ${soldOut ? `<span class="soldout-chip">Sold out</span>` : ""}
                            ${percentOff >= 1 && !soldOut ? `<span class="off-chip off-chip-card">${percentOff}% off</span>` : ""}
                            ${
                                badge
                                    ? `
                                        <span class="product-badge">
                                            ${escapeHtml(badge)}
                                        </span>
                                    `
                                    : ""
                            }

                            <img
                                src="${escapeAttribute(image)}"
                                alt="${escapeAttribute(name)}"
                                class="product-image"
                                loading="lazy"
                            >
                        </div>

                        <div class="product-card-content">
                            <h3>${escapeHtml(name)}</h3>

                            <div class="product-price">
                                <span class="current-price">
                                    ₹${price}
                                </span>

                                ${
                                    oldPrice > price
                                        ? `
                                            <span class="old-price">
                                                ₹${oldPrice}
                                            </span>
                                        `
                                        : ""
                                }
                            </div>
                        </div>
                    </a>

                    <button type="button" class="fav-btn"
                        data-fav-id="${escapeAttribute(id)}"
                        data-fav-name="${escapeAttribute(name)}"
                        data-fav-price="${price}"
                        data-fav-image="${escapeAttribute(image)}"
                        aria-label="Save ${escapeAttribute(name)} to favourites"
                        aria-pressed="false">
                        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                    </button>
                `;

                const productImage =
                    card.querySelector(".product-image");

                productImage.addEventListener("error", () => {
                    productImage.src = "assets/logo-web.png";
                }, { once: true });

                productsContainer.appendChild(card);
            });

            const noProducts =
                document.getElementById("no-products");

            if (noProducts) {
                noProducts.hidden =
                    productsContainer.querySelectorAll(".product-card").length > 0;
            }

            /* Notify script.js to reapply the selected filter */
            document.dispatchEvent(
                new CustomEvent("productsLoaded")
            );
        },

        (error) => {
            console.error("Products loading error:", error);

            productsContainer.innerHTML = `
                <p class="error-message">
                    Unable to load products.
                    Please try again later.
                </p>
            `;
        }
    );
}


/* ==========================================
   HTML ESCAPING
   ========================================== */

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeAttribute(value) {
    return escapeHtml(value);
}
