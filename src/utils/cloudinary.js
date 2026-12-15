import { v2 as cloudinary } from "cloudinary";
import { response } from "express";
import fs from 'fs'

cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY, 
    api_secret: process.env.CLOUDINARY_API_SECRET 
});

// upload file 
const uploadOnCloudinary = async (localFilePath) => {
    try{
        if(!localFilePath) return null;
        const response = await cloudinary.uploader.upload(loacalFilePath, {
            resource_type: "auto"
        })
        console.log("Flile has been uploaded on cloudinary", response.url)

        fs.unlinkSync(localFilePath)
        return response
    }catch(err){
        console.log("Cloudinary upload error:", err);
        fs.unlinkSync(localFilePath) // remove the locally saved file as upload operation got failed 
        return null;
    }
}

export {uploadOnCloudinary}
