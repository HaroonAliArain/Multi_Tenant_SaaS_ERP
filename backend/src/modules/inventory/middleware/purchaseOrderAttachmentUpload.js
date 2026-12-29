import multer from "multer";
import AppError from "../../../core/errors/appError.js";

const allowedMimeTypes = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB limit
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            callback(new AppError(
                "Only PDF, JPEG, and PNG files are accepted for purchase order attachments",
                400,
                "VALIDATION_ERROR"
            ));
            return;
        }
        callback(null, true);
    },
});

const purchaseOrderAttachmentUpload = (req, res, next) => {
    upload.single("attachment")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            next(new AppError(
                tooLarge ? "Attachment must be 10 MB or smaller" : "Invalid file upload",
                tooLarge ? 413 : 400,
                tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR"
            ));
            return;
        }

        next(error);
    });
};

export default purchaseOrderAttachmentUpload;
