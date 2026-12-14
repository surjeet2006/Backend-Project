import { v2 } from "cloudinary";
import { response } from "express";
import fs from 'fs'

cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY, 
    api_secret: process.env.CLOUDINARY_API_SECRET 
});

// upload file 
const uploadFile = async (loacalFilePath) => {
    try{
        if(!loacalFilePath) return null;
        const reponse = await cloudinary.uploader.upload(loacalFilePath, {
            resource_type: "auto"
        })
        console.log("Flile has been uploaded on cloudinary", response.url)
        return response
    }catch(err){
        fs.unlinkSync(loacalFilePath) // remove the locally saved file as upload operation got failed 
        return null;
    }
}

export {uploadFile}
