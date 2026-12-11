/* Add product: shows the chosen photos as tiles, lets you add more and remove one */
(function () {
    "use strict";

    var input = document.getElementById("product-image");
    var grid = document.getElementById("ap-photos");
    var count = document.getElementById("ap-count");

    if (!input || !grid) return;

    var MAX = 5;
    var current = [];
    var urls = [];

    function sameFile(a, b) {
        return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
    }

    /* put our list back into the real file input so the form sends it */
    function sync() {
        try {
            var dt = new DataTransfer();
            current.forEach(function (file) { dt.items.add(file); });
            input.files = dt.files;
        } catch (error) { /* very old browser: the input keeps what the picker gave */ }
    }

    function render() {
        urls.forEach(function (u) { URL.revokeObjectURL(u); });
        urls = [];
        grid.innerHTML = "";

        current.forEach(function (file, i) {
            var slot = document.createElement("div");
            slot.className = "ap-slot";

            var img = document.createElement("img");
            var url = URL.createObjectURL(file);
            urls.push(url);
            img.src = url;
            img.alt = "Photo " + (i + 1);
            slot.appendChild(img);

            if (i === 0) {
                var tag = document.createElement("span");
                tag.className = "ap-tag";
                tag.textContent = "Main";
                slot.appendChild(tag);
            }

            var x = document.createElement("button");
            x.type = "button";
            x.className = "ap-x";
            x.setAttribute("aria-label", "Remove photo " + (i + 1));
            x.textContent = "×";
            x.addEventListener("click", function () {
                current.splice(i, 1);
                sync();
                render();
            });
            slot.appendChild(x);

            grid.appendChild(slot);
        });

        for (var k = current.length; k < MAX; k++) {
            var empty = document.createElement("button");
            empty.type = "button";
            empty.className = "ap-slot empty";
            empty.setAttribute("aria-label", "Add a photo");
            empty.textContent = "+";
            empty.addEventListener("click", function () { input.click(); });
            grid.appendChild(empty);
        }

        var form = input.form;
        if (form) form.classList.toggle("has-new", current.length > 0);

        if (count) {
            count.textContent = current.length
                ? current.length + " of " + MAX + " photos"
                : "";
        }
    }

    /* the phone picker normally replaces the old choice: add to it instead */
    input.addEventListener("change", function () {
        var picked = Array.prototype.slice.call(input.files || []);
        var merged = current.slice();

        picked.forEach(function (file) {
            if (!merged.some(function (m) { return sameFile(m, file); })) {
                merged.push(file);
            }
        });

        if (merged.length > MAX) {
            window.alert("You can add up to " + MAX + " photos.");
            merged = merged.slice(0, MAX);
        }

        current = merged;
        sync();
        render();
    });

    render();
})();
