import { Readable } from "node:stream";
import { randomUUID } from "node:crypto";

import AppError from "../../../core/errors/appError.js";
import getTenantModel from "../../../core/utils/getTenantModel.js";
import { cloudinary, isCloudinaryConfigured } from "../../../config/cloudinary.js";
import logger from "../../../core/utils/logger.js";
import { employeeSchema } from "../models/employeeModel.js";

const MAX_DOCUMENTS_PER_EMPLOYEE = 20;
const DOWNLOAD_URL_LIFETIME_SECONDS = 5 * 60;
const FILE_FORMATS = {
    "application/pdf": {
        extension: "pdf",
        matches: (buffer) => buffer.subarray(0, 5).toString("ascii") === "%PDF-",
    },
    "image/jpeg": {
        extension: "jpg",
        matches: (buffer) => buffer.length >= 3
            && buffer[0] === 0xff
            && buffer[1] === 0xd8
            && buffer[2] === 0xff,
    },
    "image/png": {
        extension: "png",
        matches: (buffer) => buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        ),
    },
};

const parseStoredDocument = (value) => {
    if (!value.startsWith("cloudinary:")) {
        return { legacyUrl: value };
    }
    return JSON.parse(value.slice("cloudinary:".length));
};

const uploadToCloudinary = ({ file, publicId, cloudinaryClient }) => new Promise((resolve, reject) => {
    const uploadStream = cloudinaryClient.uploader.upload_stream({
        resource_type: "raw",
        type: "authenticated",
        access_mode: "authenticated",
        public_id: publicId,
        overwrite: false,
        use_filename: false,
        unique_filename: false,
    }, (error, result) => {
        if (error) {
            reject(new AppError("Employee document storage failed", 502, "FILE_STORAGE_ERROR"));
            return;
        }
        if (!result?.public_id) {
            reject(new AppError("Employee document storage returned no file ID", 502, "FILE_STORAGE_ERROR"));
            return;
        }
        resolve(result);
    });
    Readable.from([file.buffer]).pipe(uploadStream);
});

const removeCloudinaryAsset = (publicId, cloudinaryClient) => new Promise((resolve, reject) => {
    cloudinaryClient.uploader.destroy(
        publicId,
        { resource_type: "raw", type: "authenticated", invalidate: true },
        (error, result) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(result);
        }
    );
});

const uploadEmployeeDocument = async ({
    tenantId,
    tenantConnection,
    employeeId,
    file,
    cloudinaryClient = cloudinary,
    cloudinaryConfigured = isCloudinaryConfigured(),
}) => {
    if (!/^[a-f\d]{24}$/i.test(employeeId)) {
        throw new AppError("Invalid employee ID", 400, "VALIDATION_ERROR");
    }
    if (!file) {
        throw new AppError("A document file is required", 400, "VALIDATION_ERROR");
    }
    const format = FILE_FORMATS[file.mimetype];
    if (!format || !format.matches(file.buffer)) {
        throw new AppError("Document file content does not match its file type", 400, "VALIDATION_ERROR");
    }
    if (!cloudinaryConfigured) {
        throw new AppError(
            "Employee document storage is unavailable because Cloudinary is not configured",
            503,
            "FILE_STORAGE_NOT_CONFIGURED"
        );
    }

    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employee = await Employee.findOne({ _id: employeeId, tenantId });
    if (!employee) {
        throw new AppError("Employee not found", 404, "NOT_FOUND");
    }
    if (employee.documents.length >= MAX_DOCUMENTS_PER_EMPLOYEE) {
        throw new AppError(
            "Employee document limit reached",
            409,
            "DOCUMENT_LIMIT_REACHED"
        );
    }

    const publicId = `employee-private/${randomUUID()}.${format.extension}`;
    const result = await uploadToCloudinary({ file, publicId, cloudinaryClient });
    const originalName = file.originalname
        .split(/[\\/]/)
        .pop()
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .slice(0, 255);
    const document = {
        publicId: result.public_id,
        format: format.extension,
        originalName,
        size: file.size || 0,
        uploadedAt: new Date(),
    };

    employee.documents.push(`cloudinary:${JSON.stringify(document)}`);
    try {
        await employee.save();
    } catch (error) {
        try {
            await removeCloudinaryAsset(result.public_id, cloudinaryClient);
        } catch (cleanupError) {
            logger.error("Failed to remove orphaned employee document from Cloudinary", {
                employeeId,
                error: cleanupError.message,
            });
        }
        throw error;
    }

    return document;
};

const getEmployeeDocuments = async ({
    tenantId,
    tenantConnection,
    employeeId,
    cloudinaryClient = cloudinary,
    cloudinaryConfigured = isCloudinaryConfigured(),
}) => {
    if (!/^[a-f\d]{24}$/i.test(employeeId)) {
        throw new AppError("Invalid employee ID", 400, "VALIDATION_ERROR");
    }
    const Employee = getTenantModel(tenantConnection, "Employee", employeeSchema);
    const employee = await Employee.findOne({ _id: employeeId, tenantId }).lean();
    if (!employee) {
        throw new AppError("Employee not found", 404, "NOT_FOUND");
    }

    const documents = employee.documents.map(parseStoredDocument);
    if (documents.some((document) => !document.legacyUrl) && !cloudinaryConfigured) {
        throw new AppError(
            "Employee document downloads are unavailable because Cloudinary is not configured",
            503,
            "FILE_STORAGE_NOT_CONFIGURED"
        );
    }

    return documents.map((document, index) => {
        if (document.legacyUrl) {
            return { index, url: document.legacyUrl };
        }
        const expiresAt = Math.floor(Date.now() / 1000) + DOWNLOAD_URL_LIFETIME_SECONDS;
        return {
            index,
            originalName: document.originalName,
            uploadedAt: document.uploadedAt,
            downloadUrl: cloudinaryClient.utils.private_download_url(
                document.publicId,
                document.format,
                {
                    resource_type: "raw",
                    type: "authenticated",
                    expires_at: expiresAt,
                }
            ),
            expiresAt: new Date(expiresAt * 1000).toISOString(),
        };
    });
};

export { getEmployeeDocuments, uploadEmployeeDocument };
