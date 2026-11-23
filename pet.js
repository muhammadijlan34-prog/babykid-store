/* =========================================================
   BABY KID — playful touches
   1. A little bunny head that follows the mouse / your finger
   2. The hero logo card tilts and squishes when pressed
   ========================================================= */

(function () {

    "use strict";

    var reduceMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
        return;
    }

    var finePointer =
        window.matchMedia &&
        window.matchMedia("(pointer: fine)").matches;

    /* ---------- 1. Bunny that follows the pointer ---------- */

    var pet = document.createElement("div");
    pet.className = "bunny-pet";
    pet.setAttribute("aria-hidden", "true");

    var petImg = document.createElement("img");
    petImg.src = (window.BUNNY_SRC || "assets/bunny.png");
    petImg.alt = "";
    petImg.draggable = false;

    pet.appendChild(petImg);
    document.body.appendChild(pet);

    var x = window.innerWidth / 2;
    var y = window.innerHeight / 2;
    var targetX = x;
    var targetY = y;
    var visible = false;
    var pressed = false;
    var hot = false;
    var hideTimer = null;
    var rafId = null;

    var INTERACTIVE =
        "a, button, input, select, textarea, label, [role='button'], .product-card";

    function show() {
        clearTimeout(hideTimer);

        if (!visible) {
            visible = true;
            x = targetX;
            y = targetY;
            pet.classList.add("on");
        }

        if (!rafId) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function hide() {
        visible = false;
        pet.classList.remove("on");
    }

    function tick() {
        rafId = null;

        var dx = targetX - x;
        var dy = targetY - y;

        x += dx * 0.24;
        y += dy * 0.24;

        var tilt = Math.max(-22, Math.min(22, dx * 0.9));
        var scale = pressed ? 0.78 : hot ? 1.3 : 1;

        pet.style.transform =
            "translate3d(" + x + "px," + y + "px,0) " +
            "translate(-50%,-62%) rotate(" + tilt + "deg) " +
            "scale(" + scale + ")";

        if (visible || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
            rafId = requestAnimationFrame(tick);
        }
    }

    function checkHot(target) {
        hot = Boolean(target && target.closest && target.closest(INTERACTIVE));
    }

    /* Mouse / trackpad */
    {

        document.addEventListener("pointermove", function (event) {
            if (event.pointerType === "touch") return;

            targetX = event.clientX;
            targetY = event.clientY;

            checkHot(event.target);
            document.documentElement.classList.add("pet-cursor");
            show();
        }, { passive: true });

        document.addEventListener("pointerdown", function (event) {
            if (event.pointerType === "touch") return;
            pressed = true;
        });

        document.addEventListener("pointerup", function () {
            pressed = false;
        });

        document.documentElement.addEventListener("mouseleave", function () {
            hide();
        });
    }

    /* Touch screens: appears under your finger while touching */
    document.addEventListener("touchstart", function (event) {
        var touch = event.touches[0];
        if (!touch) return;

        targetX = touch.clientX;
        targetY = touch.clientY - 34;   /* just above the fingertip */
        pressed = true;

        checkHot(event.target);
        show();
    }, { passive: true });

    document.addEventListener("touchmove", function (event) {
        var touch = event.touches[0];
        if (!touch) return;

        targetX = touch.clientX;
        targetY = touch.clientY - 34;
    }, { passive: true });

    function touchEnd() {
        pressed = false;
        hideTimer = setTimeout(hide, 700);
    }

    document.addEventListener("touchend", touchEnd, { passive: true });
    document.addEventListener("touchcancel", touchEnd, { passive: true });


    /* ---------- 2. Hero: tilting logo card + spreading colour blobs ---------- */

    var hero = document.querySelector(".hero-section");
    var card = document.querySelector(".hero-logo-card");
    var blob1 = document.querySelector(".hero-blob-1");
    var blob2 = document.querySelector(".hero-blob-2");

    if (hero && card) {

        var holding = false;

        function setCard(rx, ry, scale, lx, ly, gx, gy, glare) {
            card.style.setProperty("--rx", rx.toFixed(2) + "deg");
            card.style.setProperty("--ry", ry.toFixed(2) + "deg");
            card.style.setProperty("--s", scale);
            card.style.setProperty("--lx", lx.toFixed(1) + "px");
            card.style.setProperty("--ly", ly.toFixed(1) + "px");
            card.style.setProperty("--gx", gx.toFixed(0) + "%");
            card.style.setProperty("--gy", gy.toFixed(0) + "%");
            card.style.setProperty("--go", glare);
        }

        function moveCard(clientX, clientY) {
            var rect = card.getBoundingClientRect();

            var px = (clientX - rect.left) / rect.width - 0.5;
            var py = (clientY - rect.top) / rect.height - 0.5;

            px = Math.max(-0.75, Math.min(0.75, px));
            py = Math.max(-0.75, Math.min(0.75, py));

            var strength = holding ? 34 : 14;

            setCard(
                -py * strength,
                px * strength,
                holding ? 0.93 : 1.02,
                px * -16,
                py * -16,
                (px + 0.5) * 100,
                (py + 0.5) * 100,
                holding ? 0.9 : 0.45
            );
        }

        function restCard() {
            holding = false;
            card.classList.remove("is-pressed");
            setCard(0, 0, 1, 0, 0, 50, 50, 0);
        }

        function spreadBlobs(clientX, clientY, press) {
            [[blob1, 0.34], [blob2, 0.34]].forEach(function (pair) {
                var blob = pair[0];
                if (!blob) return;

                var rect = blob.getBoundingClientRect();
                var cx = rect.left + rect.width / 2;
                var cy = rect.top + rect.height / 2;

                var dx = (clientX - cx) * pair[1];
                var dy = (clientY - cy) * pair[1];

                blob.style.transform =
                    "translate(" + dx.toFixed(0) + "px," + dy.toFixed(0) + "px) " +
                    "scale(" + (press ? 2.1 : 1.25) + ")";
            });
        }

        function calmBlobs() {
            [blob1, blob2].forEach(function (blob) {
                if (blob) blob.style.transform = "";
            });
        }

        card.addEventListener("pointerdown", function (event) {
            holding = true;
            card.classList.add("is-pressed");
            moveCard(event.clientX, event.clientY);
        });

        card.addEventListener("pointermove", function (event) {
            if (event.pointerType === "mouse" || holding) {
                moveCard(event.clientX, event.clientY);
            }
        });

        card.addEventListener("pointerleave", function (event) {
            if (event.pointerType === "mouse") restCard();
        });

        ["pointerup", "pointercancel"].forEach(function (name) {
            window.addEventListener(name, function () {
                if (holding) restCard();
                calmBlobs();
            });
        });

        hero.addEventListener("pointermove", function (event) {
            if (event.pointerType === "mouse" || holding) {
                spreadBlobs(event.clientX, event.clientY, holding);
            }
        });

        hero.addEventListener("pointerdown", function (event) {
            spreadBlobs(event.clientX, event.clientY, true);
        });

        hero.addEventListener("pointerleave", calmBlobs);
    }

})();
