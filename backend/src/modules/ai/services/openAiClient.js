import AppError from "../../../core/errors/appError.js";
import env from "../../../config/env.js";

const ensureOpenAiConfigured = (apiKey = env.geminiApiKey) => {
    if (!apiKey) {
        throw new AppError(
            "AI features are unavailable because GEMINI_API_KEY is not configured",
            503,
            "AI_NOT_CONFIGURED"
        );
    }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-3.8-flash",
];

const uniqueModels = (primary) => {
    const ordered = [primary, ...FALLBACK_MODELS].filter(Boolean);
    return [...new Set(ordered)];
};

/**
 * Gemini generateContent client (native Google Generative Language API).
 * Uses GEMINI_API_KEY + GEMINI_MODEL from env — never hardcode keys.
 */
const createOpenAiClient = ({
    apiKey = env.geminiApiKey,
    model = env.geminiModel || "gemini-3.5-flash-lite",
    fetchImpl = globalThis.fetch,
    maxAttempts = 2,
} = {}) => async ({ system, user }) => {
    ensureOpenAiConfigured(apiKey);

    if (typeof fetchImpl !== "function") {
        throw new AppError("This Node.js runtime does not support fetch", 503, "AI_UNAVAILABLE");
    }

    const requestBody = JSON.stringify({
        systemInstruction: {
            parts: [{ text: system }],
        },
        contents: [
            {
                role: "user",
                parts: [{ text: user }],
            },
        ],
        generationConfig: {
            temperature: 0.2,
        },
    });

    let lastError;

    for (const activeModel of uniqueModels(model)) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent`;

        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
            let response;
            try {
                response = await fetchImpl(endpoint, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-goog-api-key": apiKey,
                    },
                    body: requestBody,
                    signal: AbortSignal.timeout(45_000),
                });
            } catch (error) {
                lastError = new AppError(
                    `AI provider request failed: ${error.message}`,
                    502,
                    "AI_PROVIDER_ERROR"
                );
                if (attempt < maxAttempts) {
                    await sleep(500 * attempt);
                    continue;
                }
                break;
            }

            let payload;
            try {
                payload = await response.json();
            } catch {
                lastError = new AppError("AI provider returned an invalid response", 502, "AI_PROVIDER_ERROR");
                break;
            }

            if (!response.ok) {
                const providerMessage = payload?.error?.message ? `: ${payload.error.message}` : "";
                const isTransient = response.status === 429 || response.status === 503;
                const isMissingModel = response.status === 404;
                lastError = new AppError(
                    `AI provider rejected the request${providerMessage}`,
                    502,
                    "AI_PROVIDER_ERROR",
                    { providerStatus: response.status, details: payload?.error, model: activeModel }
                );

                if (isTransient && attempt < maxAttempts) {
                    await sleep(700 * attempt);
                    continue;
                }
                if (isTransient || isMissingModel) {
                    break;
                }
                throw lastError;
            }

            const parts = payload?.candidates?.[0]?.content?.parts;
            const text = Array.isArray(parts)
                ? parts.map((part) => part?.text).filter(Boolean).join("\n").trim()
                : "";

            if (!text) {
                lastError = new AppError("AI provider returned no generated content", 502, "AI_PROVIDER_ERROR");
                break;
            }

            return text;
        }
    }

    throw lastError || new AppError("AI provider request failed", 502, "AI_PROVIDER_ERROR");
};

export { ensureOpenAiConfigured };
export default createOpenAiClient;
