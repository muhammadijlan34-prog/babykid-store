/* Makes phone photos small before they are uploaded.
   A 4 MB photo becomes about 300 KB, so uploads finish in a few seconds. */

export async function prepareImage(file, maxSide = 1600, quality = 0.82) {
    try {
        if (!file || !file.type || !file.type.startsWith("image/")) return file;
        if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

        /* already small: leave it alone */
        if (file.size < 350 * 1024) return file;

        let bitmap;

        try {
            bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        } catch (error) {
            bitmap = await createImageBitmap(file);
        }

        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
        const width = Math.round(bitmap.width * scale);
        const height = Math.round(bitmap.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(bitmap, 0, 0, width, height);

        if (bitmap.close) bitmap.close();

        const blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", quality)
        );

        /* if it did not get smaller, keep the original */
        if (!blob || blob.size >= file.size) return file;

        return new File(
            [blob],
            file.name.replace(/\.[^.]+$/, "") + ".jpg",
            { type: "image/jpeg", lastModified: Date.now() }
        );
    } catch (error) {
        console.warn("Could not shrink the photo, uploading the original:", error);
        return file;
    }
}
