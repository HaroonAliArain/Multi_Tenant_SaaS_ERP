const sendSuccess = (
    res, {
        statusCode = 200,
        message = "Request successful",
        data = null,
    } = {}
) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};

const sendError = (
    res, {
        statusCode = 500,
        message = "Internal server error",
        code = "INTERNAL_SERVER_ERROR",
        errors = null,
    } = {}
) => {
    return res.status(statusCode).json({
        success: false,
        message,
        code,
        errors,
    });
};

export { sendSuccess, sendError };