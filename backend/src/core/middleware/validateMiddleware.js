import { ZodError } from "zod";

import AppError from "../errors/appError.js";
import ERROR_CODES from "../errors/errorCodes.js";

const validateMiddleware = (schema) => {
    return (req, res, next) => {
        try {
            const validatedData = schema.parse(req.body);
            req.body = validatedData;

            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const validationErrors = error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                }));

                return next(
                    new AppError(
                        "Request validation failed",
                        400,
                        ERROR_CODES.VALIDATION_ERROR,
                        validationErrors
                    )
                );
            }

            return next(error);
        }
    };
};

export default validateMiddleware;