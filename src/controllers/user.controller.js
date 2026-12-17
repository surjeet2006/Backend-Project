import {asyncHandler} from '../utils/asyncHandler.js'
import {ApiError} from '../utils/ApiError.js'
import {User} from '../models/user.model.js'

import { uploadOnCloudinary } from '../utils/cloudinary.js' 

import { ApiResponse } from '../utils/ApiResponse.js'
import jwt from 'jsonwebtoken'

const generateAccessAndRefreshToken = async (userId) => {
    try{
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken  // Stores refresh token in MongoDB
        await user.save({ validateBeforeSave: false }); // saves the updated user document in MongoDB without running Mongoose schema validations first.

        return {accessToken, refreshToken}

    }catch(err){
        throw new ApiError(500, "Something went wrong while generating refresh and access token")
    }
}

/*
await user.save(): Runs validations and saves
await user.save({ validateBeforeSave: false }): Skips automatic validations and saves

Our main purpose is to update the refresh token.
We don't need to run all the schema validations again because the user has already been created and validated during registration.

*/
const registerUser = asyncHandler(async (req, res) =>{
   // get user details from frontend
   // validation - user details must not be empty
   // check if user already exists: username, email
   // check for images - avatar
   // upload them to cloudinary
   // create user object -- create entry in db
   // remove password and refresh token field from response
   // check for user creation
   // return res

    const {fullname, email, username, password} = req.body  //req.body –> Contains data (text-data) sent by the client in an HTTP request (usually through a POST request).
    console.log("email:",email)

    if([fullname, email, password].some((field) => field?.trim() === "")){
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or: [{email}, {username}]
    })
    if(existedUser){
        throw new ApiError(409, "User already exists")
    }

    //console.log(req.files)  // req.files -> contains the uploaded files

    const avatarLocalpath =  req.files?.avatar?.[0]?.path
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path

    if(!avatarLocalpath){  // Checks whether the user provided an avatar
        throw new ApiError(400, "Avatar file is required")
    }

    const avatar = await uploadOnCloudinary(avatarLocalpath)
    
    if(!avatar){  // Checks whether Cloudinary successfully uploaded it
        throw new ApiError(404, "Avatar upload on cloudinary failed")
    }

    let coverImage = null;
    if(coverImageLocalPath){
        coverImage = await uploadOnCloudinary(coverImageLocalPath)
    }


    const user = await User.create({
        fullname,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        email,
        password,
        username : username.toLowerCase()
    })
    const createdUser = await User.findById(user._id).select("-password -refreshToken") // - sign means to exclude

    if(!createdUser){
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User rgistered successfully")
    )

})

// field.trim(): Calls trim directly; throws an error if field is null/undefined.

// field?.trim(): Calls trim only if field isn't null or undefined.

/*
What does req.files contain?
It will have an object similar to:

{
    avatar: [
        {
            fieldname: "avatar",
            originalname: "profile.jpg",
            path: "public/temp/profile.jpg"
        }
    ],

    coverImage: [
        {
            fieldname: "coverImage",
            originalname: "cover.jpg",
            path: "public/temp/cover.jpg"
        }
    ]
}
*/

const loginUser = asyncHandler(async (req, res) => {
    // req.boby --> obtain data
    // username or email
    // find the user 
    // password check 
    // access and refresh token
    // send cookie
    // send response -- successfully login

    const {email, username, password} = req.body

    if(!username && !email){
        throw new ApiError(400, "username or email is required")
    }

    const user = await User.findOne({
        $or: [{username}, {email}]
    })

    if(!user){
        throw new ApiError(400, "User does not exist")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(401, "Password incorrect")
    }

    const {accessToken, refreshToken} = await generateAccessAndRefreshToken(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    // seding cookie
    const options = {
        httpOnly: true, // Frontend JavaScript cannot directly access these cookies using document.cookie.
        secure: true  // Cookies are sent only over HTTPS.
    }
    return res
    .status(200)
    .cookie("accessToken", accessToken, options) // Stores in the browser's cookies.
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200,
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "user logged In Successfully"
        )
    )
})


const logoutUser = asyncHandler(async (req, res) => {
    // 1. Get the logged-in user's ID ==> req.user._id
    // 2. Find the user in MongoDB
    // 3. Remove the refresh token
    // 4. Set cookie options ==> This ensures the browser clears the correct cookies.
    // 5. Clear authentication cookies
    // 6. Send the success response
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {refreshToken: 1}
        },
        {
            returnDocument: 'after'  // This option tells Mongoose to return the updated document after the update.
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User looged out"))
})

/*

Removing the refresh token prevents the user from obtaining new access tokens. Clearing the access token cookie removes their current browser credential. The existing access token itself remains valid until expiry unless you implement token revocation.

# One important distinction
Removing the refresh token does NOT immediately invalidate an already-issued access token.

For example:
    1.User logs out.
    2.Their access token has 10 minutes remaining.
    3.If someone still possesses that access token, it may continue working until it expires.

Your clearCookie() removes the browser's copy, but it does not revoke the JWT itself.
That's why access tokens should have relatively short expiry times.

*/


// Generates new tokens and replaces the old refresh token
const refreshAccessToken = asyncHandler(async (req, res) => {
    // Get the incoming refresh token from browser cookies.
    // Validate whether the refresh token exists.
    // Verify the refresh token using JWT.
    // Find the user in MongoDB using the decoded user ID.
    // Compare the incoming refresh token and refresh token stored in MongoDB.
    // Generates a new access token and new refresh token.
    // Updates both browser cookies.
    // Send success response

    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken){
        throw new ApiError(401, "unauthorized request")
    }

    const decodedToken = jwt.verify(
        incomingRefreshToken,
        process.env.REFRESH_TOKEN_SECRET
    )

    const user = await User.findById(decodedToken?._id)

    if(!user){
        throw new ApiError(401, "Invalid refresh token")
    }

    if(incomingRefreshToken !== user?.refreshToken){
        throw new ApiError(401, "refresh token is used or expired")
    }

    const {accessToken: newAccessToken, refreshToken: newRefreshToken} = await generateAccessAndRefreshToken(user._id)

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie("accessToken", newAccessToken, options)
    .cookie("refreshToken", newRefreshToken, options)
    .json(
        new ApiResponse(
            200,
            {},
            "Access token refreshed"
        )
    )

})

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const {oldPassword, newPassword, confirmPassword} = req.body

    const user = await User.findById(req.user._id)

    const isPasswordValid = await user.isPasswordCorrect(oldPassword)

    if(!isPasswordValid){
        throw new ApiError(400, "Invalid old Password")
    }

    if(newPassword !== confirmPassword){
        throw new ApiError(400, "Password mismatch")
    }

    user.password = newPassword
    await user.save({validateBeforeSave: false})

    return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed succesfully"))

})

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
    .status(200)
    .json(new ApiResponse(200, req.user, "current user fetched successfully"))
})

const updateAccountDetails = asyncHandler(async (req, res) => {
    const {fullname, email} = req.body

    if(!fullname || !email){
        throw new ApiError(400, "All fiels are required")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                fullname,
                email: email
            },
            
        },
        {
            returnDocument: 'after'
        }
    ).select("-password -refreshToken")
    
    return res
    .status(200)
    .json(new ApiResponse(200, user, "Account details updated successfully"))
})

const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path

    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar file is missing")
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath)

    if(!avatar){
        throw new ApiError(400, "Upload on cloudinay got failed")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                avatar: avatar.url
            }
        },
        {
           returnDocument: 'after' 
        }
    ).select("-password -refreshToken")

    return res
    .status(200)
    .json(new ApiResponse(200, user, "Avatar file has been changed successfully"))
})

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path

    if(!coverImageLocalPath){
        throw new ApiError(400, "coverImage file is missing")
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath)

    if(!coverImage){
        throw new ApiError(400, "Upload on cloudinay got failed")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                coverImage: coverImage.url
            }
        },
        {
           returnDocument: 'after' 
        }
    ).select("-password -refreshToken")

    return res
    .status(200)
    .json(new ApiResponse(200, user, "coverImage has been changed successfully"))
})

export {
    registerUser, 
    loginUser, 
    logoutUser, 
    refreshAccessToken, changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,

}
