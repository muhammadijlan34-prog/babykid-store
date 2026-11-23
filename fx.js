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

    window.addEventListener("bk:order", function (event) {
        var form = event.detail && event.detail.target;
        var btn = form && form.querySelector
            ? (form.querySelector(".order-whatsapp-btn") || form)
            : form;

        celebrate(btn);
    });

})();
