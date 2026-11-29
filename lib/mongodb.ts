import { MongoClient } from "mongodb";
import mongoose, { type Mongoose } from "mongoose";

declare global {
  var mongooseCache:
    | {
        conn: Mongoose | null;
        promise: Promise<Mongoose> | null;
      }
    | undefined;
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const cached = globalThis.mongooseCache ?? { conn: null, promise: null };
globalThis.mongooseCache = cached;

/**
 * Serverless-safe Mongoose connection singleton cached on `globalThis`.
 * Reuses existing connections across hot reloads in development and warm invocations in serverless.
 */
export async function connectDB(): Promise<Mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "Please define the MONGODB_URI environment variable inside .env.local"
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

function createClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;

  // Defer missing-env error until awaited so `next build` doesn't fail without `.env.local`.
  if (!uri) {
    const missingUriError = () =>
      Promise.reject(
        new Error(
          "Please define the MONGODB_URI environment variable inside .env.local"
        )
      );

    return {
      then: (onFulfilled, onRejected) =>
        missingUriError().then(onFulfilled, onRejected),
      catch: (onRejected) => missingUriError().catch(onRejected),
      finally: (onFinally) => missingUriError().finally(onFinally),
      [Symbol.toStringTag]: "Promise",
    } as Promise<MongoClient>;
  }

  if (!globalThis._mongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis._mongoClientPromise = client.connect();
  }

  return globalThis._mongoClientPromise;
}

/**
 * Cached native MongoClient promise for `@auth/mongodb-adapter`.
 */
export const clientPromise: Promise<MongoClient> = createClientPromise();
