import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import jwt from 'jsonwebtoken'


export const verifyJWT = asyncHandler(async (req, _, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "")
    
        if(!token){
            throw new ApiError(401, "Unathorized request")
        }
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken")
    
        if(!user){
            throw new ApiError(401, "Invalid Access Token")
        }
    
        req.user = user;
        next()  // Allows to proceed to the next middleware or controller.
    } catch (err) {
        throw new ApiError(401, err?.message || "Invalid access token")
    }
})
/*
## req.cookies?.accessToken :
    This gets the access token from browser cookies.
    req.cookies contains cookies sent by the browser.
For example:
    req.cookies = {
        accessToken: "abc123",
        refreshToken: "xyz456"
    }

## req.header("Authorization") :
    This retrieves the Authorization header from the incoming HTTP request.
For example, a frontend or Postman request might send:
Authorization: Bearer abc123xyz

So: req.header("Authorization")
Returns: "Bearer abc123xyz"

## jwt.verify() checks:
    Whether the token's signature is valid.
    Whether the token has expired.
    Whether the token was signed using the expected secret.

If verification succeeds, it returns the decoded payload.
For example:
    {
        _id: "123456",
        email: "rahul@gmail.com",
        username: "rahul"
    }

## req.user = user;
    This is particularly important.
    You are attaching the authenticated user's information to the request object.
    Makes user information available to subsequent controllers.
    Now other controllers can access it using:  // logout funtion
        req.user._id
        req.user.email
        req.user.username

*/