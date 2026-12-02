/* =========================================================
   Fast loading: show the last saved data instantly, then
   refresh from Firebase in the background.
   First visit works as before; every later visit feels instant.
   ========================================================= */

import {
    onValue
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

const PREFIX = "bk-cache:";

function readCache(key) {
    try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        return null;
    }
}

function writeCache(key, json) {
    try {
        localStorage.setItem(PREFIX + key, json);
    } catch (error) { /* storage full or blocked: ignore */ }
}

function fakeSnapshot(data) {
    return {
        exists: () => data !== null && data !== undefined,
        val: () => data
    };
}

export function onValueCached(dbRef, callback, errorCallback) {
    const key = String(dbRef);

    let shownJson = null;

    const cached = readCache(key);

    if (cached && cached.json) {
        try {
            shownJson = cached.json;
            callback(fakeSnapshot(JSON.parse(cached.json)));
        } catch (error) {
            shownJson = null;
        }
    }

    return onValue(
        dbRef,
        (snapshot) => {
            const json = JSON.stringify(snapshot.val());

            writeCache(key, JSON.stringify({ json }));

            /* nothing changed since the cached copy was shown */
            if (json === shownJson) {
                return;
            }

            shownJson = json;
            callback(snapshot);
        },
        errorCallback
    );
}
