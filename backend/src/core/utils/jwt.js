import jwt from "jsonwebtoken";
import crypto from "crypto";
import env from "../../config/env.js";


const generateAccessToken = (payload) => {
    return jwt.sign(payload, env.jwtAccessSecret, {
        expiresIn: "15m",
    });
};

const generateRefreshToken = (payload) => {
    return jwt.sign({
        ...payload,
        tokenId: crypto.randomUUID(),
    },
        env.jwtRefreshSecret,
        {
            expiresIn: "7d",
        }
    );
};

const verifyAccessToken = (token) => {
    return jwt.verify(token, env.jwtAccessSecret);
};

const verifyRefreshToken = (token) => {
    return jwt.verify(token, env.jwtRefreshSecret);
};

export { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken };