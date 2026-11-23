/* =========================================================
   BABY KID — Favourites
   Customers save items with the heart, then send the whole
   list to the shop on WhatsApp in one message.
   ========================================================= */

(function () {

    "use strict";

    var WHATSAPP_NUMBER = "919995953131";
    var KEY = "bk-favourites";

    function read() {
        try {
            var data = JSON.parse(localStorage.getItem(KEY) || "[]");
            return Array.isArray(data) ? data : [];
        } catch (error) {
            return [];
        }
    }

    var items = read();

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(items));
        } catch (error) { /* storage full or blocked */ }
    }

    function indexOf(id) {
        for (var i = 0; i < items.length; i++) {
            if (items[i].id === id) return i;
        }
        return -1;
    }

    /* ---------- header button + drawer ---------- */

    var headerBtn = document.createElement("button");
    headerBtn.type = "button";
    headerBtn.className = "fav-header-btn";
    headerBtn.setAttribute("aria-label", "Open favourites");
    headerBtn.innerHTML =
        '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' +
        '<span class="fav-count" hidden>0</span>';

    var actions = document.querySelector(".header-actions");
    if (actions) {
        actions.insertBefore(headerBtn, actions.firstChild);
    }

    var overlay = document.createElement("div");
    overlay.className = "fav-overlay";

    var drawer = document.createElement("aside");
    drawer.className = "fav-drawer";
    drawer.setAttribute("aria-label", "Your favourites");
    drawer.innerHTML =
        '<div class="fav-drawer-head"><h2>Your favourites</h2>' +
        '<button type="button" class="fav-close" aria-label="Close">×</button></div>' +
        '<div class="fav-list"></div>' +
        '<div class="fav-empty">Tap the heart on any product to save it here.</div>' +
        '<div class="fav-drawer-foot">' +
        '<button type="button" class="primary-btn fav-order">Order all on WhatsApp</button>' +
        '<button type="button" class="fav-clear">Clear all</button></div>';

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    var list = drawer.querySelector(".fav-list");
    var empty = drawer.querySelector(".fav-empty");
    var foot = drawer.querySelector(".fav-drawer-foot");
    var countEl = headerBtn.querySelector(".fav-count");

    function open() {
        drawer.classList.add("open");
        overlay.classList.add("open");
        document.documentElement.classList.add("fav-lock");
    }

    function close() {
        drawer.classList.remove("open");
        overlay.classList.remove("open");
        document.documentElement.classList.remove("fav-lock");
    }

    function productUrl(id) {
        try {
            var url = new URL("product.html", window.location.href);
            url.search = "?id=" + encodeURIComponent(id);
            url.hash = "";
            return url.href;
        } catch (error) {
            return "product.html?id=" + encodeURIComponent(id);
        }
    }

    function render() {
        list.innerHTML = "";

        items.forEach(function (item) {
            var row = document.createElement("div");
            row.className = "fav-row";

            var link = document.createElement("a");
            link.href = "product.html?id=" + encodeURIComponent(item.id);
            link.className = "fav-row-link";

            var img = document.createElement("img");
            img.src = item.image;
            img.alt = "";
            img.loading = "lazy";

            var info = document.createElement("span");
            var name = document.createElement("strong");
            name.textContent = item.name;
            var price = document.createElement("em");
            price.textContent = "₹" + item.price;
            info.append(name, price);

            link.append(img, info);

            var remove = document.createElement("button");
            remove.type = "button";
            remove.className = "fav-remove";
            remove.setAttribute("aria-label", "Remove " + item.name);
            remove.textContent = "×";
            remove.addEventListener("click", function () {
                toggle(item);
            });

            row.append(link, remove);
            list.appendChild(row);
        });

        var has = items.length > 0;
        empty.hidden = has;
        foot.hidden = !has;
        list.hidden = !has;

        countEl.textContent = String(items.length);
        countEl.hidden = !has;

        syncButtons();
    }

    function syncButtons() {
        var buttons = document.querySelectorAll(".fav-btn[data-fav-id]");

        for (var i = 0; i < buttons.length; i++) {
            var on = indexOf(buttons[i].getAttribute("data-fav-id")) > -1;
            buttons[i].classList.toggle("is-on", on);
            buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
        }
    }

    function toggle(item) {
        var at = indexOf(item.id);

        if (at > -1) {
            items.splice(at, 1);
        } else {
            items.push(item);
        }

        save();
        render();
    }

    document.addEventListener("click", function (event) {
        var btn = event.target.closest && event.target.closest(".fav-btn[data-fav-id]");

        if (!btn) return;

        event.preventDefault();
        event.stopPropagation();

        toggle({
            id: btn.getAttribute("data-fav-id"),
            name: btn.getAttribute("data-fav-name") || "Baby Kid item",
            price: Number(btn.getAttribute("data-fav-price")) || 0,
            image: btn.getAttribute("data-fav-image") || ""
        });

        btn.classList.remove("pop");
        void btn.offsetWidth;
        btn.classList.add("pop");
    }, true);

    headerBtn.addEventListener("click", open);
    overlay.addEventListener("click", close);
    drawer.querySelector(".fav-close").addEventListener("click", close);

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") close();
    });

    drawer.querySelector(".fav-clear").addEventListener("click", function () {
        items = [];
        save();
        render();
    });

    drawer.querySelector(".fav-order").addEventListener("click", function () {
        if (!items.length) return;

        var lines = ["Hi Baby Kid, I'd like to order these:", ""];

        items.forEach(function (item, i) {
            lines.push((i + 1) + ". " + item.name + " - ₹" + item.price);
            lines.push(productUrl(item.id));
            lines.push("");
        });

        window.dispatchEvent(new CustomEvent("bk:order", {
            detail: { target: drawer.querySelector(".fav-order") }
        }));

        window.open(
            "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n")),
            "_blank"
        );
    });

    /* new cards appear after Firebase loads: keep hearts in sync */
    var pending = false;

    new MutationObserver(function () {
        if (pending) return;
        pending = true;

        requestAnimationFrame(function () {
            pending = false;
            syncButtons();
        });
    }).observe(document.body, { childList: true, subtree: true });

    render();

})();
