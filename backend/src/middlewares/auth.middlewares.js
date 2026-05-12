import jwt from 'jsonwebtoken'
import dotenv from "dotenv"
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/user.models.js';
import { asyncHandler } from '../utils/asyncHandler.js';

dotenv.config()

export const verifyJWT = asyncHandler(async (req, res, next)=>{
    const incomingAccessToken = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

    if(!incomingAccessToken){
        throw new ApiError(401, "Unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(incomingAccessToken, process.env.ACCESS_TOKEN_SECRET);
        
        const user = await User.findById(decodedToken._id).select("-refreshToken -password")

        if(!user){
            throw new ApiError(401, "token expired or invalid");
        }

        req.user = user;

        next();
    } catch (error) {
        throw new ApiError(401, error.message || 'token expired or invalid')
    }
})