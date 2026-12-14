import mongoose from "mongoose"
import { DB_NAME } from "./constants.js"

import { app } from "./app.js"
import connectDB from "./db/index.js"
// require('dotenv').config({path: './env'})
import dotenv from "dotenv"

dotenv.config({  // a function that loads environment variables from your .env file into Node.js's process.env.
    path: './env'
})

connectDB()
.then(() => {
    app.listen(process.env.PORT || 3000, () => {
        console.log(`Server is running on port ${process.env.PORT}`)
    })
})
.catch((err) => {
    console.log("MONGODB connection failed",err)
})

// Correct Order : 
// Database connection first → Server second → API requests third.


/*
import express from 'express'
const app = express()

( async () => {
    try{
        await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`)

        app.on("error", (err) => {
            console.log("ERROR", err)
            throw err
        })

        app.listen(process.env.PORT, () => {
            console.log(`App is listening on port ${process.env.PORT}`)
        })
    }
    catch(error){
        console.log("ERROR",error)
        throw err
    }
})

*/

