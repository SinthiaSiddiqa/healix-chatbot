import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/dbConfig";
import Chat from "@/models/chat.model";
import { requireAuth } from "@/lib/auth";

function jsonError(message, status = 400, details) {
  const payload = { error: message };

  if (details) {
    payload.details = details;
  }

  return NextResponse.json(payload, { status });
}

function buildChatTitle(messages = [], result) {
  if (result?.prediction_label) {
    return `Result: ${result.prediction_label}`;
  }

  const firstUserMessage = messages.find(
    (message) => message.type === "user" && message.text?.trim()
  );

  if (firstUserMessage?.text) {
    return firstUserMessage.text.trim().slice(0, 42);
  }

  return "New Healix chat";
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function serializeChat(chat) {
  return {
    id: chat._id?.toString?.() || chat.id,
    user: chat.user?.toString?.() || chat.user,
    title: chat.title || "New Healix chat",
    customTitle: chat.customTitle || "",
    status: chat.status || "intro",
    chatMode: chat.chatMode || "intro",
    messages: Array.isArray(chat.messages) ? chat.messages : [],
    answers: chat.answers || {},
    currentIndex: Number(chat.currentIndex) || 0,
    result: chat.result || null,
    isArchived: Boolean(chat.isArchived),
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
  };
}

function cleanMessages(messages = []) {
  if (!Array.isArray(messages)) return [];

  return messages
    .filter((message) => message?.id && message?.type)
    .map((message) => ({
      id: String(message.id),
      type: String(message.type),
      text: String(message.text || ""),
      isTyping: Boolean(message.isTyping),
      createdAt: message.createdAt || new Date().toISOString(),
    }));
}

export async function GET(req, { params }) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    const { chatId } = await params;

    if (!isValidObjectId(chatId)) {
      return jsonError("Invalid chat id.", 400);
    }

    await connectDB();

    const chat = await Chat.findOne({
      _id: chatId,
      user: auth.user.id,
      isArchived: false,
    });

    if (!chat) {
      return jsonError("Chat not found.", 404);
    }

    return NextResponse.json(
      {
        message: "Chat fetched successfully.",
        chat: serializeChat(chat),
      },
      { status: 200 }
    );
  } catch (err) {
    return jsonError("Failed to fetch chat.", 500, err?.message);
  }
}

export async function PATCH(req, { params }) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    const { chatId } = await params;

    if (!isValidObjectId(chatId)) {
      return jsonError("Invalid chat id.", 400);
    }

    const body = await req.json().catch(() => null);

    if (!body) {
      return jsonError("Request body is required.", 400);
    }

    await connectDB();

    const chat = await Chat.findOne({
      _id: chatId,
      user: auth.user.id,
      isArchived: false,
    });

    if (!chat) {
      return jsonError("Chat not found.", 404);
    }

    if (Array.isArray(body.messages)) {
      chat.messages = cleanMessages(body.messages);
    }

    if (body.answers && typeof body.answers === "object") {
      chat.answers = body.answers;
    }

    if (body.result !== undefined) {
      chat.result = body.result;
    }

    if (body.currentIndex !== undefined) {
      chat.currentIndex = Number(body.currentIndex) || 0;
    }

    if (body.chatMode) {
      chat.chatMode = body.chatMode;
    }

    if (body.status) {
      chat.status = body.status;
    }

    if (body.customTitle !== undefined) {
      const cleanCustomTitle = String(body.customTitle || "").trim();

      chat.customTitle = cleanCustomTitle;

      if (cleanCustomTitle) {
        chat.title = cleanCustomTitle;
      }
    }

    if (body.title !== undefined) {
      const cleanTitle = String(body.title || "").trim();

      if (cleanTitle) {
        chat.title = cleanTitle;
      }
    }

    if (!chat.customTitle && Array.isArray(chat.messages)) {
      chat.title = buildChatTitle(chat.messages, chat.result);
    }

    await chat.save();

    return NextResponse.json(
      {
        message: "Chat updated successfully.",
        chat: serializeChat(chat),
      },
      { status: 200 }
    );
  } catch (err) {
    return jsonError("Failed to update chat.", 500, err?.message);
  }
}

export async function DELETE(req, { params }) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    const { chatId } = await params;

    if (!isValidObjectId(chatId)) {
      return jsonError("Invalid chat id.", 400);
    }

    await connectDB();

    const deletedChat = await Chat.findOneAndDelete({
      _id: chatId,
      user: auth.user.id,
    });

    if (!deletedChat) {
      return jsonError("Chat not found.", 404);
    }

    return NextResponse.json(
      {
        message: "Chat deleted successfully.",
      },
      { status: 200 }
    );
  } catch (err) {
    return jsonError("Failed to delete chat.", 500, err?.message);
  }
}