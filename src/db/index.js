import mongoose from 'mongoose'  // An ODM (Object Data Modeling) library that helps Node.js interact with MongoDB.
// You can interact with MongoDB directly using the MongoDB Node.js driver, but Mongoose provides additional features that make working with databases easier.
import { DB_NAME } from '../constants.js'


const connectDB = async () => {
    try{
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URL}/${DB_NAME}`)
        console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`)
    }
    catch(error){
        console.log("MONGODB connection FAILED", error)
        process.exit(1)
    }
}
// mongoose.connect(): Establishes the connection between Node.js application and MongoDB
// await: Waits until the connection succeeds or fails.
export default connectDB