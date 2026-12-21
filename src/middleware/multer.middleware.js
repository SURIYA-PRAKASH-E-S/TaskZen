import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ApiResponse } from "../utils/api-response.js";

const storage=multer.diskStorage({
    destination:function(req,file,cb){
        cb(null,`./public/images`)
    },
    filename:function(req,file,cb){
        cb(null,`${Date.now()}-${file.originalname}`)
    },
});

export const upload=multer({
    storage,
    limits:{
        fileSize:1*1000*1000
    },
});

export const profileImageDirectory = path.resolve(
    process.env.PROFILE_UPLOAD_DIR ||
    fileURLToPath(new URL("../../public/images/profiles", import.meta.url))
);

const imageExtensions = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

const profileImageStorage = multer.diskStorage({
    destination(_req, _file, callback) {
        mkdir(profileImageDirectory, { recursive: true }, (error) => {
            callback(error, profileImageDirectory);
        });
    },
    filename(_req, file, callback) {
        callback(null, `${randomUUID()}${imageExtensions[file.mimetype]}`);
    },
});

const profileImageUpload = multer({
    storage: profileImageStorage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter(_req, file, callback) {
        if (!imageExtensions[file.mimetype]) {
            const error = new Error("Choose a JPEG, PNG, or WebP image.");
            error.statusCode = 400;
            callback(error);
            return;
        }

        callback(null, true);
    },
}).single("avatar");

export function uploadProfileImage(req, res, next) {
    profileImageUpload(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const statusCode = error instanceof multer.MulterError ? 400 : error.statusCode || 500;
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Profile images must be 5 MB or smaller."
            : error.statusCode === 400
                ? error.message
                : error instanceof multer.MulterError
                    ? "Select one image using the avatar field."
                    : "Profile image upload failed.";

        res.status(statusCode).json(new ApiResponse(statusCode, null, message));
    });
}