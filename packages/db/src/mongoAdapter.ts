import mongoose, { Schema, type Model } from 'mongoose';

export interface AutoWebMongoDoc {
  _id: string;
  kind: string;
  siteId?: string;
  payload: unknown;
  updatedAt: string;
}

const globalForMongo = globalThis as typeof globalThis & {
  __autowebMongoPromise?: Promise<typeof mongoose>;
};

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export async function connectMongo(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (!globalForMongo.__autowebMongoPromise) {
    globalForMongo.__autowebMongoPromise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000,
      })
      .catch((err) => {
        globalForMongo.__autowebMongoPromise = undefined;
        throw err;
      });
  }
  return globalForMongo.__autowebMongoPromise;
}

const autoWebSchema = new Schema<AutoWebMongoDoc>(
  {
    _id: { type: String, required: true },
    kind: { type: String, required: true, index: true },
    siteId: { type: String, required: false, index: true },
    payload: { type: Schema.Types.Mixed, required: true },
    updatedAt: { type: String, required: true },
  },
  { minimize: false }
);

/**
 * MongoDB Atlas model backing the exact same @autoweb/core record shapes
 * used by the local JSON store adapter (zero divergence between adapters).
 */
export const MongoDocumentModel: Model<AutoWebMongoDoc> =
  (mongoose.models.AutoWebDocument as Model<AutoWebMongoDoc> | undefined) ??
  mongoose.model<AutoWebMongoDoc>('AutoWebDocument', autoWebSchema);
