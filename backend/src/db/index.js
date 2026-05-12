import mongoose from "mongoose";
import dotenv from "dotenv";
import { db_name } from "../utils/constants.js";

dotenv.config({
    path: "./.env"
})

async function connectDb(){
    try{
        await mongoose.connect(`${process.env.MONGO_URI}${db_name}`);
        console.log(`Mongodb connected successfully ✅`)
    }catch(error){
        console.log(`Mongodb connection failed ❌`);
        process.exit(1);
    }
    
}

export {connectDb};