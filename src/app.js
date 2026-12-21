// Configure Express and register the API routes.
import express from "express";
import { profileImageDirectory } from "./middleware/multer.middleware.js";
const app=express();
import cors from "cors";

//basic configuration
app.use(express.json({limit:"16kb"}));
app.use(express.urlencoded({extended:true,limit:"16kb"}))
app.use(express.static("public"))
app.use("/images/profiles", express.static(profileImageDirectory))


import cookieParser from "cookie-parser";
app.use(cookieParser())


// Allow requests from the configured frontend origins.
const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((url) => url.trim()) : []),
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
import healthcheckrouter from "./routes/heathcheck.route.js";

import authRouter from "./routes/auth.routes.js";
 
import projectRouter from "./routes/project.routes.js";

import taskRouter from "./routes/task.routes.js";

import noteRouter from "./routes/notes.routes.js";

app.use("/api/v1/auth",authRouter);  // Mount the authentication routes.

app.use("/api/v1/healthcheck",healthcheckrouter);
 // Express routes each request to a controller, which can query the database and return JSON.
app.use("/api/v1/projects",projectRouter);  // Project routes

app.use("/api/v1/tasks", taskRouter);

app.use("/api/v1/notes",noteRouter);

app.get("/",(req,res)=>{
    res.send("Welcome to TaskZen! This is the backend API server for the TaskZen application. You can use the /api/v1 endpoints to interact with the application data.");
});

app.get("/test-zone",(req,res)=>{
    res.send("This is the TaskZen frontend test zone. You can use this endpoint to test your frontend code.");
});

export default app;
