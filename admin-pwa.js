/* Baby Kid Admin — makes the admin panel installable as an app */

(function () {

    if ("serviceWorker" in navigator) {
        window.addEventListener("load", function () {
            navigator.serviceWorker
                .register("service-worker.js")
                .catch(function (error) {
                    console.warn("Service worker not registered:", error);
                });
        });
    }

    var installEvent = null;
    var installBtn = document.getElementById("install-admin-app");

    window.addEventListener("beforeinstallprompt", function (event) {
        event.preventDefault();
        installEvent = event;

        if (installBtn) {
            installBtn.hidden = false;
        }
    });

    if (installBtn) {
        installBtn.addEventListener("click", function () {
            if (!installEvent) return;

            installEvent.prompt();
            installEvent.userChoice.finally(function () {
                installEvent = null;
                installBtn.hidden = true;
            });
        });
    }

    window.addEventListener("appinstalled", function () {
        if (installBtn) installBtn.hidden = true;
    });

})();
