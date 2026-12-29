import assert from "node:assert/strict";
import { Writable } from "node:stream";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1/erp_test";
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-with-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-with-at-least-32-characters";

const {
    getEmployeeDocuments,
    uploadEmployeeDocument,
} = await import("../../src/modules/employees/services/employeeDocumentService.js");

const employeeId = "507f1f77bcf86cd799439011";
const tenantId = "tenant-test";

const createCloudinaryMock = () => {
    const uploaded = [];
    const signedDownloads = [];
    const client = {
        uploader: {
            upload_stream: (options, callback) => {
                const stream = new Writable({
                    write(chunk, encoding, done) {
                        uploaded.push(Buffer.from(chunk));
                        done();
                    },
                });
                stream.on("finish", () => callback(null, { public_id: options.public_id }));
                return stream;
            },
            destroy: async () => ({ result: "ok" }),
        },
        utils: {
            private_download_url: (...args) => {
                signedDownloads.push(args);
                return "https://cloudinary.example/signed-download";
            },
        },
    };
    return { client, uploaded, signedDownloads };
};

const createConnection = (employee) => ({
    models: {
        Employee: {
            findOne: () => ({
                lean: async () => employee,
                then: (resolve, reject) => Promise.resolve(employee).then(resolve, reject),
            }),
        },
    },
});

test("uploads only validated employee document content to private Cloudinary storage", async () => {
    const employee = {
        documents: [],
        save: async () => {},
    };
    const { client, uploaded } = createCloudinaryMock();
    const file = {
        buffer: Buffer.from("%PDF-1.7\nemployee document"),
        mimetype: "application/pdf",
        originalname: "identity.pdf",
    };

    const document = await uploadEmployeeDocument({
        tenantId,
        tenantConnection: createConnection(employee),
        employeeId,
        file,
        cloudinaryClient: client,
        cloudinaryConfigured: true,
    });

    assert.equal(document.originalName, "identity.pdf");
    assert.equal(uploaded[0].toString(), file.buffer.toString());
    assert.equal(employee.documents.length, 1);
    assert.match(employee.documents[0], /^cloudinary:/);
});

test("rejects a file whose contents do not match its declared type", async () => {
    const { client } = createCloudinaryMock();
    let databaseRead = false;
    const connection = {
        models: {
            Employee: {
                findOne: () => {
                    databaseRead = true;
                    const employee = { documents: [] };
                    return {
                        lean: async () => employee,
                        then: (resolve, reject) => Promise.resolve(employee).then(resolve, reject),
                    };
                },
            },
        },
    };

    await assert.rejects(
        uploadEmployeeDocument({
            tenantId,
            tenantConnection: connection,
            employeeId,
            file: {
                buffer: Buffer.from("not a pdf"),
                mimetype: "application/pdf",
                originalname: "fake.pdf",
            },
            cloudinaryClient: client,
            cloudinaryConfigured: true,
        }),
        (error) => error.statusCode === 400
    );
    assert.equal(databaseRead, false);
});

test("lists employee files with short-lived authenticated Cloudinary download links", async () => {
    const document = {
        publicId: "employee-private/example.pdf",
        format: "pdf",
        originalName: "identity.pdf",
        uploadedAt: "2026-01-01T00:00:00.000Z",
    };
    const { client, signedDownloads } = createCloudinaryMock();
    const documents = await getEmployeeDocuments({
        tenantId,
        tenantConnection: createConnection({
            documents: [`cloudinary:${JSON.stringify(document)}`],
        }),
        employeeId,
        cloudinaryClient: client,
        cloudinaryConfigured: true,
    });

    assert.equal(documents[0].originalName, "identity.pdf");
    assert.equal(documents[0].downloadUrl, "https://cloudinary.example/signed-download");
    assert.equal(signedDownloads[0][0], document.publicId);
    assert.equal(signedDownloads[0][2].type, "authenticated");
    assert.ok(signedDownloads[0][2].expires_at > Math.floor(Date.now() / 1000));
});
