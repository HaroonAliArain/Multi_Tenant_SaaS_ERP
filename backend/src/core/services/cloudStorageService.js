import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";
import { cloudinary, isCloudinaryConfigured } from "../../config/cloudinary.js";
import AppError from "../errors/appError.js";

const DEFAULT_LIFETIME_SECONDS = 5 * 60; // 5 minutes

const uploadFileToCloudinary = async ({
    file,
    folder = "saas-erp-files",
    resourceType = "raw",
    type = "authenticated",
    cloudinaryClient = cloudinary,
}) => {
    if (!isCloudinaryConfigured()) {
        throw new AppError(
            "Cloud storage is unavailable because Cloudinary is not configured",
            503,
            "FILE_STORAGE_NOT_CONFIGURED"
        );
    }

    if (!file || !file.buffer) {
        throw new AppError("File buffer is required for upload", 400, "VALIDATION_ERROR");
    }

    const originalName = file.originalname
        ? file.originalname.split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255)
        : "file";
    const extension = originalName.includes(".") ? originalName.split(".").pop().toLowerCase() : "bin";
    const publicId = `${folder}/${randomUUID()}.${extension}`;

    const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinaryClient.uploader.upload_stream(
            {
                resource_type: resourceType,
                type,
                access_mode: type === "authenticated" ? "authenticated" : undefined,
                public_id: publicId,
                overwrite: false,
                use_filename: false,
                unique_filename: false,
            },
            (error, result) => {
                if (error) {
                    reject(new AppError(`File storage failed: ${error.message}`, 502, "FILE_STORAGE_ERROR"));
                    return;
                }
                if (!result?.public_id) {
                    reject(new AppError("File storage returned no identifier", 502, "FILE_STORAGE_ERROR"));
                    return;
                }
                resolve(result);
            }
        );

        if (uploadStream && typeof uploadStream.write === "function" && typeof uploadStream.end === "function") {
            uploadStream.write(file.buffer);
            uploadStream.end();
        } else if (uploadStream) {
            Readable.from([file.buffer]).pipe(uploadStream);
        } else {
            reject(new AppError("Could not initialize upload stream", 502, "FILE_STORAGE_ERROR"));
        }
    });

    return {
        publicId: uploadResult.public_id,
        originalName,
        format: extension,
        size: file.size,
        uploadedAt: new Date(),
    };
};

const getSignedDownloadUrl = ({
    publicId,
    format,
    resourceType = "raw",
    type = "authenticated",
    lifetimeSeconds = DEFAULT_LIFETIME_SECONDS,
    cloudinaryClient = cloudinary,
}) => {
    if (!isCloudinaryConfigured()) {
        throw new AppError(
            "Cloud storage downloads unavailable because Cloudinary is not configured",
            503,
            "FILE_STORAGE_NOT_CONFIGURED"
        );
    }

    const expiresAt = Math.floor(Date.now() / 1000) + lifetimeSeconds;
    const downloadUrl = cloudinaryClient.utils.private_download_url(
        publicId,
        format,
        {
            resource_type: resourceType,
            type,
            expires_at: expiresAt,
        }
    );

    return {
        downloadUrl,
        expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
};

const deleteCloudinaryFile = async ({
    publicId,
    resourceType = "raw",
    type = "authenticated",
    cloudinaryClient = cloudinary,
}) => {
    if (!isCloudinaryConfigured() || !publicId) {
        return;
    }

    return new Promise((resolve, reject) => {
        cloudinaryClient.uploader.destroy(
            publicId,
            { resource_type: resourceType, type, invalidate: true },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(result);
            }
        );
    });
};

export {
    uploadFileToCloudinary,
    getSignedDownloadUrl,
    deleteCloudinaryFile,
    isCloudinaryConfigured,
};
