import mongoose from "mongoose";

const { Schema } = mongoose;

const MESSAGE_TYPES = ["user", "bot", "system"];
const CHAT_MODES = ["intro", "assessment", "complete"];
const CHAT_STATUSES = ["intro", "assessment", "completed"];

const ChatMessageSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: MESSAGE_TYPES,
      required: true,
    },

    text: {
      type: String,
      trim: true,
      default: "",
    },

    isTyping: {
      type: Boolean,
      default: false,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

const ChatSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "New Healix chat",
    },

    customTitle: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    status: {
      type: String,
      enum: CHAT_STATUSES,
      default: "intro",
      index: true,
    },

    chatMode: {
      type: String,
      enum: CHAT_MODES,
      default: "intro",
    },

    messages: {
      type: [ChatMessageSchema],
      default: [],
    },

    answers: {
      type: Schema.Types.Mixed,
      default: {},
    },

    currentIndex: {
      type: Number,
      default: 0,
      min: 0,
    },

    result: {
      type: Schema.Types.Mixed,
      default: null,
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    minimize: true,
    versionKey: false,
  }
);

// Latest chat list for each user
ChatSchema.index({ user: 1, isArchived: 1, updatedAt: -1, _id: -1 });

// Search/filter chats by user and status
ChatSchema.index({ user: 1, status: 1, updatedAt: -1, _id: -1 });

// Important fix:
// Do not use next() here because in your current setup it is not being passed.
// This prevents: "next is not a function"
ChatSchema.pre("validate", function limitMessages() {
  if (Array.isArray(this.messages) && this.messages.length > 300) {
    this.messages = this.messages.slice(-300);
  }
});

ChatSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString?.() || ret._id;

    if (ret.user?._id) {
      ret.user = ret.user._id.toString();
    } else if (ret.user?.toString) {
      ret.user = ret.user.toString();
    }

    delete ret._id;

    return ret;
  },
});

export default mongoose.models.Chat || mongoose.model("Chat", ChatSchema);