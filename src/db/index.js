import mongoose from "mongoose";

const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URL);
    // Log the connected endpoint without credentials or connection options.
    const { host, port, name } = mongoose.connection;
    const hostname = host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
    console.log(`MongoDB is connected: mongodb://${hostname}:${port}/${encodeURIComponent(name)}`);
};

export default connectDB;
