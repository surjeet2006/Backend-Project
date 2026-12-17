import mongoose, {Schema} from "mongoose";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const userSchema = new Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        lowerCase: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowerCase: true,
        trim: true
    },
    fullname: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    avatar: {
        type: String,  // cloudinary url
        required: true,
    },
    coverImage: {
        type: String,
    },
    watchHistory: [
        {
            type: Schema.Types.ObjectId,
            ref: "Video"
        }
    ],
    password: {
        type: String,
        required:[true, "password is required"]
    },
    refreshToken: {
        type: String
    }
    
}, {timestamps: true})

// pre("save"): A middleware that runs before a user document is saved to MongoDB.
userSchema.pre("save", async function (){
    if(!this.isModified("password")) return;  // If the password hasn't changed, skip hashing. Here 'this' refers to current user document
    this.password = await bcrypt.hash(this.password, 10)
})
// arrow functions don't have their own this. They inherit this from their surrounding lexical scope.

// It validdates password during login
userSchema.methods.isPasswordCorrect = function (password){  
    return bcrypt.compare(password, this.password)  // bcrypt.compare() returns a Promise and this Promise will be resolved to: true or false
}

userSchema.methods.generateAccessToken = function (){
    return jwt.sign(
        {  // payload : This is the data you want to store inside the token.
            _id: this.id,
            email: this.email,
            username: this.username,
            fullname: this.fullname
        },
        process.env.ACCESS_TOKEN_SECRET, // This is a secret key used to sign the JWT.
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
// MongoDB automatically generates _id, and Mongoose provides id as its string representation.
// this._id : ObjectId("675abc1234567890abcdef12")  // MongoDB's actual ObjectId.
// this.id  : "675abc1234567890abcdef12" // Mongoose's string representation of _id.


userSchema.methods.generateRefreshToken = function (){
    return jwt.sign(
        {
            _id: this.id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export const User = mongoose.model("User", userSchema)

/*
Important: Where should you store the refresh token?
Usually, you have two common approaches:
    1. Store it in a database so you can validate and revoke it.
    2. Store it in a secure, httpOnly, secure cookie.

A common implementation also rotates refresh tokens (issues a new refresh token when one is used) and invalidates the previous one.

Important concept:
Token expiry: The maximum time a token can be used.
Token invalidation: Making a token unusable before its expiry.
*/