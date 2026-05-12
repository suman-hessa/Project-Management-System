import express from "express"
import dotenv from "dotenv"
import cors from "cors"
import cookieParser from "cookie-parser"
dotenv.config({
    path: "./.env"
})

const app = express()
const port = process.env.PORT || 8000

// basic config
app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({extended: true, limit: "16kb"}))
app.use(express.static("public"));
app.use(cookieParser());

// cors config
app.use(cors({
    origin: process.env.CORS_ORIGIN || "*",
    Credential: true,
    methods: ['GET', 'PUT', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-type', 'authorization']
}))

app.get("/", (req, res)=>{
    res.send("Suman boss");
})

// healthcheck route

import healthCheckerRoute from "./src/routes/healthcheck.routes.js"
app.use("/api/v1/healthcheck", healthCheckerRoute);

// user routes
import userRouter from "./src/routes/user.routes.js"
app.use("/api/v1/users", userRouter);

import projectRouter from "./src/routes/project.routes.js"
app.use("/api/v1/projects", projectRouter)

import taskRouter from "./src/routes/task.routes.js"
app.use("/api/v1/tasks", taskRouter)

import notesRouter from "./src/routes/notes.routes.js"
app.use("/api/v1/notes", notesRouter)

export default app;

