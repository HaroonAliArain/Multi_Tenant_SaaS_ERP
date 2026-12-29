import { sendSuccess } from "../../../core/utils/response.js";
import { getEmployeeDocuments as listDocuments, uploadEmployeeDocument } from "../services/employeeDocumentService.js";

const getEmployeeDocumentsController = async (req, res) => {
    const documents = await listDocuments({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
    });
    return sendSuccess(res, { data: { documents } });
};

const uploadEmployeeDocumentController = async (req, res) => {
    const document = await uploadEmployeeDocument({
        tenantId: req.user.tenantId,
        tenantConnection: req.tenantConnection,
        employeeId: req.params.id,
        file: req.file,
    });
    return sendSuccess(res, {
        statusCode: 201,
        message: "Employee document uploaded successfully",
        data: { document },
    });
};

export {
    getEmployeeDocumentsController,
    uploadEmployeeDocumentController,
};
