import { Schema, model, Document, Types } from "mongoose"

export interface IVehicle extends Document {
  userId: Types.ObjectId
  nickname: string
  brand: string
  vehicle_model: string
  year: number
  registrationNumber: string | null
  categoryId: Types.ObjectId
  classId: Types.ObjectId
  isPrimary: boolean
  isActive: boolean
  image?: { url: string; publicId: string }
  lastWashAt?: Date | null
  washIntervalDays: number
  createdAt: Date
  updatedAt: Date
}

const vehicleSchema = new Schema<IVehicle>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    nickname: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    vehicle_model: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    registrationNumber: { type: String, default: null, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "VehicleCategory", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "VehicleClass", required: true },
    isPrimary: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    image: {
      url: { type: String },
      publicId: { type: String },
    },
    lastWashAt: { type: Date, default: null },
    washIntervalDays: { type: Number, default: 15, min: 1, max: 365 },
  },
  {
    timestamps: true,
  }
)

export const VehicleModel = model<IVehicle>("Vehicle", vehicleSchema)
