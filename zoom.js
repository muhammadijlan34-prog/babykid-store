/* =========================================================
   BABY KID — pinch / double-tap / wheel zoom for the photo
   viewer on the product page
   ========================================================= */

(function () {

    "use strict";

    var img = null;
    var scale = 1;
    var tx = 0;
    var ty = 0;
    var pointers = new Map();
    var startDist = 0;
    var startScale = 1;
    var lastTap = 0;
    var dragFrom = null;

    function apply() {
        if (!img) return;

        if (scale <= 1.01) {
            scale = 1;
            tx = 0;
            ty = 0;
        }

        img.style.transform =
            "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
        img.style.cursor = scale > 1 ? "grab" : "zoom-in";
    }

    function reset() {
        scale = 1;
        tx = 0;
        ty = 0;
        pointers.clear();
        apply();
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function zoomAt(newScale, clientX, clientY) {
        var rect = img.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;

        var next = clamp(newScale, 1, 4);
        var ratio = next / scale;

        tx = (clientX - cx) - ((clientX - cx) - tx) * ratio;
        ty = (clientY - cy) - ((clientY - cy) - ty) * ratio;
        scale = next;

        apply();
    }

    function dist() {
        var pts = Array.from(pointers.values());
        return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    function attach(node) {
        img = node;

        img.style.touchAction = "none";
        img.style.transition = "transform 0.12s ease-out";
        img.style.transformOrigin = "center center";
        img.style.willChange = "transform";

        /* the page's own swipe-to-change-photo must not fire while zooming */
        ["touchstart", "touchmove", "touchend"].forEach(function (name) {
            img.addEventListener(name, function (event) {
                if (scale > 1 || (event.touches && event.touches.length > 1)) {
                    event.stopPropagation();
                }
            }, { capture: true, passive: true });
        });

        img.addEventListener("wheel", function (event) {
            event.preventDefault();
            zoomAt(scale * Math.exp(-event.deltaY * 0.0022), event.clientX, event.clientY);
        }, { passive: false });

        img.addEventListener("dblclick", function (event) {
            event.preventDefault();
            zoomAt(scale > 1 ? 1 : 2.6, event.clientX, event.clientY);
        });

        img.addEventListener("pointerdown", function (event) {
            img.setPointerCapture(event.pointerId);
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (pointers.size === 2) {
                startDist = dist();
                startScale = scale;
                img.style.transition = "none";
            } else if (pointers.size === 1) {
                dragFrom = { x: event.clientX - tx, y: event.clientY - ty };

                var now = Date.now();
                if (event.pointerType === "touch" && now - lastTap < 300) {
                    zoomAt(scale > 1 ? 1 : 2.6, event.clientX, event.clientY);
                }
                lastTap = now;
            }
        });

        img.addEventListener("pointermove", function (event) {
            if (!pointers.has(event.pointerId)) return;

            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (pointers.size === 2 && startDist) {
                var pts = Array.from(pointers.values());
                zoomAt(
                    startScale * (dist() / startDist),
                    (pts[0].x + pts[1].x) / 2,
                    (pts[0].y + pts[1].y) / 2
                );
            } else if (pointers.size === 1 && scale > 1 && dragFrom) {
                tx = event.clientX - dragFrom.x;
                ty = event.clientY - dragFrom.y;
                apply();
            }
        });

        function release(event) {
            pointers.delete(event.pointerId);
            img.style.transition = "transform 0.12s ease-out";

            if (pointers.size === 1) {
                var rest = Array.from(pointers.values())[0];
                dragFrom = { x: rest.x - tx, y: rest.y - ty };
            }
        }

        img.addEventListener("pointerup", release);
        img.addEventListener("pointercancel", release);

        new MutationObserver(reset).observe(img, {
            attributes: true,
            attributeFilter: ["src"]
        });

        var closeBtn = document.getElementById("product-lightbox-close");
        if (closeBtn) closeBtn.addEventListener("click", reset);

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") reset();
        });
    }

    function find() {
        var node = document.getElementById("product-lightbox-image");

        if (node && node !== img) {
            attach(node);
        }
    }

    find();

    new MutationObserver(find).observe(document.body, {
        childList: true,
        subtree: true
    });

})();
