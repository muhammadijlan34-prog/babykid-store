/* =========================================================
   Cloudinary image helpers
   Serves smaller, lighter copies of photos that are stored
   on Cloudinary. The original photo is never changed.
   ========================================================= */

const CLOUDINARY_UPLOAD = "/image/upload/";

function isCloudinary(url) {
    return typeof url === "string" &&
        url.indexOf("res.cloudinary.com") > -1 &&
        url.indexOf(CLOUDINARY_UPLOAD) > -1;
}

/* original photo link (used when sending a photo link on WhatsApp) */
export function originalImage(url) {
    if (!isCloudinary(url)) return url;

    return url.replace(
        /\/image\/upload\/(?:[a-z]{1,3}_[^/]*\/)+/,
        CLOUDINARY_UPLOAD
    );
}

/* lighter copy: automatic format + quality, never wider than `width` */
export function optimizeImage(url, width) {
    if (!isCloudinary(url)) return url;

    var clean = originalImage(url);

    return clean.replace(
        CLOUDINARY_UPLOAD,
        CLOUDINARY_UPLOAD + "f_auto,q_auto,c_limit,w_" + width + "/"
    );
}

/* shortest working link to the original photo (no size options, no version),
   used when a photo link is sent on WhatsApp */
export function shortImageLink(url) {
    if (!isCloudinary(url)) return url;

    return originalImage(url).replace(/\/v\d+\//, "/");
}
