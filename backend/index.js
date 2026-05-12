import app from "./app.js";
import {connectDb} from "./src/db/index.js";
import dotenv from "dotenv"

dotenv.config({
    path: "./.env"
})

const port = process.env.PORT || 3000;

connectDb().then(
    app.listen(port, ()=>{
        console.log(`Server is running at port: http://localhost:${port}`)
    })
).catch((err)=>{
    console.log(`Mongodb connection failed !!`, err);
})