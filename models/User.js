import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    /* ---------------------------------------
     * BASIC INFORMATION
     * ------------------------------------- */

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    avatar: {
      type: String,
      default: "",
    },

    /* ---------------------------------------
     * ROLE
     * ------------------------------------- */

    role: {
      type: String,
      enum: ["super-admin", "admin", "developer", "viewer"],
      default: "admin",
    },

    /* ---------------------------------------
     * ACCOUNT
     * ------------------------------------- */

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    lastLogin: {
      type: Date,
      default: null,
    },

    lastLoginIP: {
      type: String,
      default: "",
    },

    /* ---------------------------------------
     * SECURITY
     * ------------------------------------- */

    failedLoginAttempts: {
      type: Number,
      default: 0,
    },

    passwordChangedAt: {
      type: Date,
      default: null,
    },

    /* ---------------------------------------
     * PREFERENCES
     * ------------------------------------- */

    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "dark",
      },

      language: {
        type: String,
        default: "en",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

/* ---------------------------------------
 * INDEXES
 * ------------------------------------- */

userSchema.index({ email: 1 });

userSchema.index({ role: 1 });

userSchema.index({ isActive: 1 });

export default mongoose.model("User", userSchema);