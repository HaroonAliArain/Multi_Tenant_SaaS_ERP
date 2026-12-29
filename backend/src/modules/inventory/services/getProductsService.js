import getTenantModel from "../../../core/utils/getTenantModel.js";

import { productSchema } from "../models/productModel.js";

const getProductsService = async ({
    tenantId, tenantConnection
}) => {
    const Product = getTenantModel(tenantConnection, "Product", productSchema);

    const products = await Product.find({ tenantId })
        .sort({ createdAt: -1 });

    return products;
};

export default getProductsService;
