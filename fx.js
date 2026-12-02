/* =========================================================
   BABY KID — small delights
   scroll reveal, bunny peeking from the footer, bunny hop on
   "back to top", celebration when an order is sent
   ========================================================= */

(function () {

    "use strict";

    var reduce =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var BUNNY = window.BUNNY_SRC || "assets/bunny.png";

    /* ---------- 0. Bottom navigation bar (phones) ---------- */

    (function () {
        var path = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
        var otherPage = path === "gallery.html" || path === "products.html" || path === "product.html" || path === "rewards.html";
        var base = otherPage ? "index.html" : "";

        var ICONS = {
            home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
            shop: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
            gallery: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
            contact: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
            rewards: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>'
        };

        var TABS = [
            { key: "home", label: "Home", href: base + "#home" },
            { key: "shop", label: "Shop", href: base + "#products" },
            { key: "gallery", label: "Gallery", href: "gallery.html" },
            { key: "rewards", label: "Rewards", href: "rewards.html" },
            { key: "contact", label: "Contact", href: base + "#contact" }
        ];

        var bar = document.createElement("nav");
        bar.className = "bottom-nav";
        bar.setAttribute("aria-label", "Main");

        TABS.forEach(function (tab) {
            var a = document.createElement("a");
            a.href = tab.href;
            a.dataset.tab = tab.key;
            a.innerHTML =
                '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[tab.key] + '</svg>' +
                '<span>' + tab.label + '</span>';
            bar.appendChild(a);
        });

        document.body.appendChild(bar);
        document.body.classList.add("has-bottom-nav");

        function setActive(key) {
            bar.querySelectorAll("a").forEach(function (a) {
                var on = a.dataset.tab === key;
                a.classList.toggle("on", on);
                if (on) a.setAttribute("aria-current", "page");
                else a.removeAttribute("aria-current");
            });
        }

        if (path === "rewards.html") {
            setActive("rewards");
        } else if (path === "gallery.html") {
            setActive("gallery");
        } else if (path === "products.html" || path === "product.html") {
            setActive("shop");
        } else {
            setActive("home");

            var SECTIONS = { home: "home", products: "shop", gallery: "gallery", contact: "contact" };

            if ("IntersectionObserver" in window) {
                var spy = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting && SECTIONS[entry.target.id]) {
                            setActive(SECTIONS[entry.target.id]);
                        }
                    });
                }, { rootMargin: "-45% 0px -50% 0px" });

                Object.keys(SECTIONS).forEach(function (id) {
                    var el = document.getElementById(id);
                    if (el) spy.observe(el);
                });
            }
        }

        /* used by the live preview, which shows several pages in one document */
        window.addEventListener("bk:view", function (event) {
            var name = event.detail;
            if (name === "rewards") setActive("rewards");
            else if (name === "gallery") setActive("gallery");
            else if (name === "product") setActive("shop");
            else setActive("home");
        });
    })();

    /* ---------- 1. Reveal on scroll ---------- */

    var REVEAL =
        ".product-card:not(.skeleton-card), .contact-card, .info-item, .visit-row, " +
        ".gallery-card, .related-card, .section-heading, .gallery-feature";

    if (!reduce && "IntersectionObserver" in window) {

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

        var seen = new WeakSet();

        var scan = function () {
            document.querySelectorAll(REVEAL).forEach(function (el, i) {
                if (seen.has(el)) return;
                seen.add(el);

                var siblings = el.parentElement ? el.parentElement.children : [];
                var at = Array.prototype.indexOf.call(siblings, el);

                el.style.transitionDelay = Math.min(at % 4, 3) * 70 + "ms";
                el.classList.add("reveal");
                io.observe(el);
            });
        };

        scan();

        var timer = null;

        new MutationObserver(function () {
            clearTimeout(timer);
            timer = setTimeout(scan, 60);
        }).observe(document.body, { childList: true, subtree: true });
    }

    /* ---------- 2. Bunny peeking out of the footer ---------- */

    var footer = document.querySelector(".site-footer");

    if (footer && !reduce) {
        var peek = document.createElement("img");
        peek.src = BUNNY;
        peek.alt = "";
        peek.className = "footer-bunny";
        peek.draggable = false;
        peek.setAttribute("aria-hidden", "true");
        footer.appendChild(peek);

        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    peek.classList.toggle("up", entry.isIntersecting);
                });
            }, { threshold: 0.35 }).observe(footer);
        } else {
            peek.classList.add("up");
        }
    }

    /* ---------- 2b. Hidden way into the admin panel ----------
       Tap the footer logo 5 times quickly to open the admin login. */

    var footerLogo = document.querySelector(".footer-logo");

    if (footerLogo) {
        var taps = 0;
        var tapTimer = null;

        footerLogo.addEventListener("click", function () {
            taps++;
            clearTimeout(tapTimer);

            if (taps >= 5) {
                taps = 0;
                window.location.href = "login.html";
                return;
            }

            tapTimer = setTimeout(function () { taps = 0; }, 1800);
        });
    }

    /* ---------- 3. Bunny hops away on "back to top" ---------- */

    var topBtn = document.getElementById("top-btn");

    if (topBtn && !reduce) {
        topBtn.addEventListener("click", function () {
            var rect = topBtn.getBoundingClientRect();

            var hopper = document.createElement("img");
            hopper.src = BUNNY;
            hopper.alt = "";
            hopper.className = "hop-bunny";
            hopper.style.left = rect.left + rect.width / 2 + "px";
            hopper.style.top = rect.top + "px";
            document.body.appendChild(hopper);

            var rise = window.innerHeight + 120;

            hopper.animate([
                { transform: "translate(-50%, 0) scale(1) rotate(0deg)", offset: 0 },
                { transform: "translate(-50%, -34px) scale(1.15) rotate(-8deg)", offset: 0.18 },
                { transform: "translate(-50%, -6px) scale(1) rotate(4deg)", offset: 0.32 },
                { transform: "translate(-50%, -60px) scale(1.15) rotate(-6deg)", offset: 0.46 },
                { transform: "translate(-50%, -" + rise + "px) scale(0.9) rotate(8deg)", offset: 1 }
            ], { duration: 1500, easing: "ease-in-out" }).onfinish = function () {
                hopper.remove();
            };
        });
    }

    /* ---------- 4. Celebration when an order is sent ---------- */

    var COLORS = ["#f0b070", "#2a323a", "#fbe3c6", "#d9822b", "#ffffff"];

    function celebrate(target) {
        if (reduce || !target) return;

        var rect = target.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;

        /* stars and dots */
        for (var i = 0; i < 18; i++) {
            var bit = document.createElement("span");
            bit.className = "burst-bit" + (i % 3 === 0 ? " star" : "");
            bit.style.left = cx + "px";
            bit.style.top = cy + "px";
            bit.style.background = COLORS[i % COLORS.length];
            document.body.appendChild(bit);

            var angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.4;
            var dist = 70 + Math.random() * 90;

            bit.animate([
                { transform: "translate(-50%, -50%) scale(0.4) rotate(0deg)", opacity: 1 },
                {
                    transform:
                        "translate(" + (Math.cos(angle) * dist - 6) + "px, " +
                        (Math.sin(angle) * dist - 6) + "px) scale(1.1) rotate(" +
                        (Math.random() * 260) + "deg)",
                    opacity: 0
                }
            ], { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.8,.3,1)" })
                .onfinish = (function (node) {
                    return function () { node.remove(); };
                })(bit);
        }

        /* balloons */
        for (var b = 0; b < 6; b++) {
            var balloon = document.createElement("span");
            balloon.className = "burst-balloon";
            balloon.style.left = cx + (b - 2.5) * 22 + "px";
            balloon.style.top = cy + "px";
            balloon.style.background = COLORS[b % 4];
            document.body.appendChild(balloon);

            var sway = (Math.random() - 0.5) * 70;

            balloon.animate([
                { transform: "translate(-50%, 0) scale(0.5)", opacity: 0 },
                { transform: "translate(calc(-50% + " + sway / 2 + "px), -80px) scale(1)", opacity: 1, offset: 0.2 },
                { transform: "translate(calc(-50% + " + sway + "px), -330px) scale(1)", opacity: 0 }
            ], { duration: 1700 + b * 130, delay: b * 60, easing: "ease-out" })
                .onfinish = (function (node) {
                    return function () { node.remove(); };
                })(balloon);
        }
    }

    /* confetti falling from the top and popping from both sides (rewards) */
    function confettiRain() {
        if (reduce) return;

        var w = window.innerWidth;
        var h = window.innerHeight;

        for (var i = 0; i < 70; i++) {
            var piece = document.createElement("span");
            piece.className = "confetti-piece";
            piece.style.left = Math.random() * w + "px";
            piece.style.background = COLORS[i % COLORS.length];
            document.body.appendChild(piece);

            var drift = (Math.random() - 0.5) * 140;

            piece.animate([
                { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
                { transform: "translate(" + drift + "px," + (h + 60) + "px) rotate(" + (360 + Math.random() * 540) + "deg)", opacity: 0.9 }
            ], { duration: 2400 + Math.random() * 2200, delay: Math.random() * 700, easing: "cubic-bezier(.3,.2,.5,1)" })
                .onfinish = (function (node) {
                    return function () { node.remove(); };
                })(piece);
        }

        [0.04, 0.96].forEach(function (side) {
            for (var k = 0; k < 22; k++) {
                var bit = document.createElement("span");
                bit.className = "confetti-piece";
                bit.style.left = side * w + "px";
                bit.style.top = h * 0.55 + "px";
                bit.style.background = COLORS[k % COLORS.length];
                document.body.appendChild(bit);

                var dir = side < 0.5 ? 1 : -1;
                var dx = dir * (80 + Math.random() * 220);
                var up = -(160 + Math.random() * 260);

                bit.animate([
                    { transform: "translate(0,0) rotate(0deg)", opacity: 1, offset: 0 },
                    { transform: "translate(" + dx * 0.6 + "px," + up + "px) rotate(200deg)", opacity: 1, offset: 0.45 },
                    { transform: "translate(" + dx + "px," + (h * 0.5) + "px) rotate(520deg)", opacity: 0, offset: 1 }
                ], { duration: 1700 + Math.random() * 700, easing: "ease-out" })
                    .onfinish = (function (node) {
                        return function () { node.remove(); };
                    })(bit);
            }
        });
    }

    window.addEventListener("bk:celebrate", function (event) {
        var target = event.detail && event.detail.target;
        confettiRain();
        celebrate(target);
    });

    window.addEventListener("bk:order", function (event) {
        var form = event.detail && event.detail.target;
        var btn = form && form.querySelector
            ? (form.querySelector(".order-whatsapp-btn") || form)
            : form;

        celebrate(btn);
    });

})();
