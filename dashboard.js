// ==========================================
// BABY KID DASHBOARD
// File: dashboard.js
// Firebase Realtime Database + Authentication
// ==========================================

import { auth, db } from "./firebase.js";
import { onValueCached } from "./fast-data.js";
import { optimizeImage } from "./img-utils.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
    ref,
    onValue,
    remove
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";


// ==========================================
// ELEMENTS
// ==========================================

const productsList =
    document.getElementById("productsList");

const addProductBtn =
    document.getElementById("addProductBtn");

const logoutBtn =
    document.getElementById("logoutBtn") ||
    document.getElementById("logout-btn");


// ==========================================
// LOGIN CHECK
// ==========================================

onAuthStateChanged(auth, (user) => {

    if (!user) {

        window.location.href = "login.html";

        return;
    }

    loadCounters();


    loadProducts();

});


// ==========================================
// LOGOUT
// ==========================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        try {

            await signOut(auth);

            window.location.href = "login.html";

        } catch (error) {

            console.error(
                "Logout error:",
                error
            );

            alert(
                "Logout failed. Please try again."
            );

        }

    });

}


// ==========================================
// ADD PRODUCT
// ==========================================

if (addProductBtn) {

    addProductBtn.addEventListener("click", () => {

        window.location.href =
            "add-product.html";

    });

}


// ==========================================
// LOAD PRODUCTS
// ==========================================

const productSearch = document.getElementById("productSearch");

if (productSearch) {
    productSearch.addEventListener("input", () => {
        const term = productSearch.value.trim().toLowerCase();

        document
            .querySelectorAll("#productsList .product-item")
            .forEach((card) => {
                card.style.display =
                    !term || (card.dataset.name || "").includes(term)
                        ? ""
                        : "none";
            });
    });
}

function loadProducts() {

    if (!productsList) {
        return;
    }


    productsList.innerHTML = `
        <p class="loading-message">
            Loading products...
        </p>
    `;


    const productsRef =
        ref(db, "products");


    onValueCached(
        productsRef,

        (snapshot) => {

            productsList.innerHTML = "";


            if (!snapshot.exists()) {

                productsList.innerHTML = `
                    <p class="empty-message">
                        No products available.
                    </p>
                `;

                return;
            }


            const products =
                snapshot.val();
const totalProducts =
    document.getElementById("totalProducts");

if (totalProducts) {
    totalProducts.textContent =
        Object.keys(products).length;
}


            Object.entries(products)
                .forEach(([id, product]) => {

                    const item =
                        document.createElement("div");


                    item.className =
                        "product-item";


                    const esc = (value) =>
                        String(value ?? "")
                            .replace(/&/g, "&amp;")
                            .replace(/</g, "&lt;")
                            .replace(/>/g, "&gt;")
                            .replace(/"/g, "&quot;");

                    const productName =
                        product.name || "Unnamed Product";

                    item.dataset.name =
                        productName.toLowerCase();

                    item.innerHTML = `
                        <div class="admin-thumb">
                            <img
                                src="${esc(optimizeImage(product.image, 500) || "assets/logo-web.png")}"
                                alt="${esc(productName)}"
                                loading="lazy"
                                onerror="this.src='assets/logo-web.png'"
                            >

                            <button
                                type="button"
                                class="edit-btn icon-btn icon-left"
                                data-id="${esc(id)}"
                                aria-label="Edit ${esc(productName)}"
                            ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>

                            <button
                                type="button"
                                class="delete-btn icon-btn icon-right"
                                data-id="${esc(id)}"
                                aria-label="Delete ${esc(productName)}"
                            ><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg></button>

                            ${product.soldOut === true
                                ? '<span class="admin-chip">Sold out</span>'
                                : ""}
                        </div>

                        <div class="admin-meta">
                            <h3>${esc(productName)}</h3>
                            <p class="admin-price">₹${esc(product.price || 0)}</p>
                            <p class="admin-cat">${esc(product.category || "")}</p>
                        </div>
                    `;

                    productsList.appendChild(item);

                });


            // ==================================
            // EDIT BUTTONS
            // ==================================

            productsList
                .querySelectorAll(".edit-btn")
                .forEach((button) => {

                    button.addEventListener(
                        "click",
                        () => {

                            const id =
                                button.dataset.id;


                            window.location.href =
                                `add-product.html?id=${encodeURIComponent(id)}`;

                        }
                    );

                });


            // ==================================
            // DELETE BUTTONS
            // ==================================

            productsList
                .querySelectorAll(".delete-btn")
                .forEach((button) => {

                    button.addEventListener(
                        "click",
                        async () => {

                            const id =
                                button.dataset.id;


                            const confirmed =
                                confirm(
                                    "Are you sure you want to delete this product?"
                                );


                            if (!confirmed) {
                                return;
                            }


                            button.disabled = true;

                            button.classList.add("is-busy");


                            try {

                                await remove(
                                    ref(
                                        db,
                                        `products/${id}`
                                    )
                                );


                                alert(
                                    "Product deleted successfully."
                                );


                            } catch (error) {

                                console.error(
                                    "Delete error:",
                                    error
                                );


                                alert(
                                    "Unable to delete product.\n\n" +
                                    error.message
                                );


                                button.disabled = false;

                                button.textContent =
                                    "Delete";

                            }

                        }
                    );

                });

        },

        (error) => {

            console.error(
                "Product loading error:",
                error
            );


            productsList.innerHTML = `
                <p class="error-message">
                    Unable to load products.
                    Please try again.
                </p>
            `;

        }
    );

}

// ==========================================
// COUNTERS (gallery photos, reward customers)
// ==========================================

function loadCounters() {

    const galleryEl = document.getElementById("totalGallery");
    const customersEl = document.getElementById("totalCustomers");

    onValueCached(
        ref(db, "gallery"),
        (snapshot) => {
            if (galleryEl) {
                galleryEl.textContent =
                    Object.keys(snapshot.val() || {}).length;
            }
        },
        () => {}
    );

    /* private data: read directly, never cached on the phone */
    onValue(
        ref(db, "loyalty/customers"),
        (snapshot) => {
            let total = 0;

            Object.values(snapshot.val() || {}).forEach((byName) => {
                total += Object.keys(byName || {}).length;
            });

            if (customersEl) customersEl.textContent = total;
        },
        () => {
            if (customersEl) customersEl.textContent = "–";
        }
    );
}
