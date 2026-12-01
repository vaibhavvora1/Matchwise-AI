let mongoose;
let listenersRegistered = false;

const loadMongoose = async () => {
  if (!mongoose) {
    mongoose = (await import("mongoose")).default;
  }

  if (!listenersRegistered) {
    mongoose.connection.on("error", (error) => {
      console.error("MongoDB connection error:", error.message);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected");
    });

    process.on("SIGINT", async () => {
      try {
        await mongoose.connection.close();
        console.log("MongoDB connection closed");
        process.exit(0);
      } catch (error) {
        console.error("Error closing MongoDB connection:", error.message);
        process.exit(1);
      }
    });

    listenersRegistered = true;
  }

  return mongoose;
};

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error(
      "MongoDB connection failed: MONGO_URI (or MONGODB_URI) is missing in environment variables",
    );
    process.exit(1);
  }

  const mongooseClient = await loadMongoose();

  if (mongooseClient.connection.readyState === 1) {
    console.log("MongoDB already connected");
    return;
  }

  if (mongooseClient.connection.readyState === 2) {
    console.log("MongoDB connection already in progress");
    return;
  }

  try {
    await mongooseClient.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    const dbName = mongooseClient.connection.name;
    const dbHost = mongooseClient.connection.host;
    console.log(`MongoDB connected (host=${dbHost}, db=${dbName})`);
    if (dbName === "test") {
      console.warn(
        "[DB Warning] Connected to default 'test' database. Ensure MONGO_URI includes an explicit database name (e.g. /genai) if your users live in another database.",
      );
    }
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

export default connectDB;
