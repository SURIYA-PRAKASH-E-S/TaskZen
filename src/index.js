import "dotenv/config";
import app from "./app.js";
import connectDB from "./db/index.js";

const port = process.env.PORT || 5000;

connectDB()
    .then(() => {
        const server = app.listen(port, () => {
            console.log(`App listening on http://localhost:${server.address().port}/`);
        });
    })
    .catch((error) => {
        console.error("TaskZen startup failed:", error.name);
        process.exit(1);
    });
