import Stripe from "stripe";

import env from "./env.js";
import AppError from "../core/errors/appError.js";

let stripeClient;

const getStripeClient = () => {
    if (!env.stripeSecretKey) {
        throw new AppError(
            "Stripe is not configured",
            503,
            "STRIPE_NOT_CONFIGURED"
        );
    }

    stripeClient ||= new Stripe(env.stripeSecretKey);
    return stripeClient;
};

export default getStripeClient;