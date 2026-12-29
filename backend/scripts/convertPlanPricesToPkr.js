/**
 * One-time helper: convert legacy USD-looking subscription plan prices to PKR.
 * Rule: if price > 0 and price < 500, treat as USD and multiply by USD_TO_PKR_RATE.
 *
 * Usage: node scripts/convertPlanPricesToPkr.js
 */
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { subscriptionPlanSchema } from "../src/modules/subscriptions/models/subscriptionPlanModel.js";
import { USD_TO_PKR_RATE, usdToPkr } from "../src/core/utils/currency.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

const run = async () => {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is required");

    await mongoose.connect(uri);
    const Plan = mongoose.models.SubscriptionPlan
        || mongoose.model("SubscriptionPlan", subscriptionPlanSchema);

    const plans = await Plan.find({}).lean();
    let updated = 0;

    for (const plan of plans) {
        const price = Number(plan.price) || 0;
        if (price <= 0 || price >= 500) continue;
        const nextPrice = usdToPkr(price);
        await Plan.updateOne({ _id: plan._id }, { $set: { price: nextPrice } });
        updated += 1;
        console.log(`${plan.slug}: ${price} USD → ${nextPrice} PKR`);
    }

    console.log(`Done. Updated ${updated} plan(s) at rate ${USD_TO_PKR_RATE}.`);
    await mongoose.disconnect();
};

run().catch(async (error) => {
    console.error(error);
    try { await mongoose.disconnect(); } catch { /* ignore */ }
    process.exit(1);
});
