import multer from "multer";
import AppError from "../../../core/errors/appError.js";

const allowedMimeTypes = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB limit for resumes
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            callback(new AppError(
                "Only PDF, DOC, and DOCX resume documents are accepted",
                400,
                "VALIDATION_ERROR"
            ));
            return;
        }
        callback(null, true);
    },
});

const candidateResumeUpload = (req, res, next) => {
    upload.single("resume")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            next(new AppError(
                tooLarge ? "Resume file must be 10 MB or smaller" : "Invalid resume upload",
                tooLarge ? 413 : 400,
                tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR"
            ));
            return;
        }

        next(error);
    });
};

export default candidateResumeUpload;
