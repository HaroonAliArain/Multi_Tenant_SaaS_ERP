import registerTenant from "../services/registerTenantService.js";

const registerTenantController = async (req, res) => {
    const result = await registerTenant(req.body);

    return res.status(201).json({
        success: true,
        message: "Tenant registered successfully",
        data: result,
    });
};

export default registerTenantController;