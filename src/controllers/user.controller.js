import {asyncHandler} from '../utils/asyncHandler.js'
import {ApiError} from '../utils/ApiError.js'
import {User} from '../models/user.model.js'

import { uploadOnCloudinary } from '../utils/cloudinary.js' 

import { ApiResponse } from '../utils/ApiResponse.js'

const generateAccessAndRefreshToken = async (userId) => {
    try{
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false });

        return {accessToken, refreshToken}

    }catch(err){
        throw new ApiError(500, "Something went wrong while generating refresh and access token")
    }
}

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
        httpOnly: true,
        secure: true
    }
    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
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
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {refreshToken: 1}
        },
        {
            returnDocument: 'after'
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

export {registerUser, loginUser, logoutUser}
