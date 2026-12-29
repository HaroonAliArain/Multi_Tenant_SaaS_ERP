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
        fileSize: 10 * 1024 * 1024, // 10 MB
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            callback(new AppError(
                "Only PDF, JPEG, and PNG files are accepted for receipts and invoices",
                400,
                "VALIDATION_ERROR"
            ));
            return;
        }
        callback(null, true);
    },
});

const expenseReceiptUpload = (req, res, next) => {
    upload.single("receipt")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            next(new AppError(
                tooLarge ? "Receipt file must be 10 MB or smaller" : "Invalid file upload",
                tooLarge ? 413 : 400,
                tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR"
            ));
            return;
        }

        next(error);
    });
};

const invoiceAttachmentUpload = (req, res, next) => {
    upload.single("attachment")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            next(new AppError(
                tooLarge ? "Attachment file must be 10 MB or smaller" : "Invalid file upload",
                tooLarge ? 413 : 400,
                tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR"
            ));
            return;
        }

        next(error);
    });
};

export {
    expenseReceiptUpload,
    invoiceAttachmentUpload,
};
