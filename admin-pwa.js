/* Baby Kid Admin — makes the admin panel installable as an app.
   Android / laptop Chrome: an Install button.
   iPhone / iPad: Safari has no install button, so the steps are shown. */

(function () {

    "use strict";

    if ("serviceWorker" in navigator) {
        window.addEventListener("load", function () {
            navigator.serviceWorker
                .register("service-worker.js")
                .catch(function (error) {
                    console.warn("Service worker not registered:", error);
                });
        });
    }

    var standalone =
        (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        window.navigator.standalone === true;

    var ua = window.navigator.userAgent || "";
    var isIOS =
        /iphone|ipad|ipod/i.test(ua) ||
        (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

    var installEvent = null;

    var loginBtn = document.getElementById("install-admin-app");
    var card = document.getElementById("install-card");
    var cardBtn = document.getElementById("install-btn");
    var hint = document.getElementById("install-hint");
    var steps = document.getElementById("install-steps");

    /* already running as an installed app: nothing to show */
    if (standalone) {
        if (card) card.hidden = true;
        if (loginBtn) loginBtn.hidden = true;
        return;
    }

    function showSteps(list) {
        if (!steps) return;
        steps.innerHTML = "";
        list.forEach(function (text) {
            var li = document.createElement("li");
            li.textContent = text;
            steps.appendChild(li);
        });
        steps.hidden = false;
    }

    /* the install card stays on the dashboard until the app is installed */
    if (card) {
        card.hidden = false;

        if (isIOS) {
            hint.textContent = "On iPhone and iPad, open this page in Safari and follow these steps:";
            showSteps([
                "Tap the Share button (the square with an arrow) at the bottom or top of Safari.",
                "Scroll down and tap \"Add to Home Screen\".",
                "Tap \"Add\". Baby Kid Admin now opens from your home screen like an app."
            ]);
            if (cardBtn) cardBtn.hidden = true;
        }
    }

    window.addEventListener("beforeinstallprompt", function (event) {
        event.preventDefault();
        installEvent = event;

        if (loginBtn) loginBtn.hidden = false;
        if (cardBtn && !isIOS) cardBtn.hidden = false;
    });

    function install() {
        if (installEvent) {
            installEvent.prompt();
            installEvent.userChoice.finally(function () {
                installEvent = null;
                if (loginBtn) loginBtn.hidden = true;
            });
            return;
        }

        /* the browser has not offered the prompt: tell the person what to do */
        if (hint) {
            hint.textContent =
                "Open the browser menu (three dots) and choose \"Install app\". " +
                "If you only see \"Add to Home screen\", that makes a shortcut, not the app: " +
                "remove old Baby Kid Admin shortcuts first, then reload this page.";
        }
    }

    if (loginBtn) loginBtn.addEventListener("click", install);
    if (cardBtn) cardBtn.addEventListener("click", install);

    window.addEventListener("appinstalled", function () {
        if (card) card.hidden = true;
        if (loginBtn) loginBtn.hidden = true;
    });

    /* with no install prompt yet, still offer the button so the help text can be shown */
    if (card && cardBtn && !isIOS) {
        cardBtn.hidden = false;
    }

})();
