const getTenantModel = (connection, modelName, schema) => {
    if (!connection) {
        throw new Error("Tenant database connection is required");
    }

    return connection.models[modelName] || connection.model(modelName, schema);
};

export default getTenantModel;