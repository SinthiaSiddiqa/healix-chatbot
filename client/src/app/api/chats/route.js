import { NextResponse } from "next/server";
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

export async function GET(req) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    await connectDB();

    const { searchParams } = new URL(req.url);

    const search = searchParams.get("search")?.trim();
    const limit = Math.min(Number(searchParams.get("limit")) || 30, 100);

    const query = {
      user: auth.user.id,
      isArchived: false,
    };

    if (search) {
      query.title = {
        $regex: search,
        $options: "i",
      };
    }

    const chats = await Chat.find(query)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json(
      {
        message: "Chats fetched successfully.",
        chats: chats.map(serializeChat),
      },
      { status: 200 }
    );
  } catch (err) {
    return jsonError("Failed to fetch chats.", 500, err?.message);
  }
}

export async function POST(req) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    const body = await req.json().catch(() => null);

    if (!body) {
      return jsonError("Request body is required.", 400);
    }

    await connectDB();

    const messages = cleanMessages(body?.messages);
    const result = body?.result || null;

    const title =
      body?.title?.trim?.() ||
      body?.customTitle?.trim?.() ||
      buildChatTitle(messages, result);

    const chat = await Chat.create({
      user: auth.user.id,
      title,
      customTitle: body?.customTitle?.trim?.() || "",
      status: body?.status || "intro",
      chatMode: body?.chatMode || "intro",
      messages,
      answers: body?.answers || {},
      currentIndex: Number(body?.currentIndex) || 0,
      result,
      isArchived: false,
    });

    return NextResponse.json(
      {
        message: "Chat created successfully.",
        chat: serializeChat(chat),
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError("Failed to create chat.", 500, err?.message);
  }
}

export async function DELETE(req) {
  try {
    const auth = await requireAuth(req);

    if (!auth.ok) {
      return auth.res;
    }

    await connectDB();

    await Chat.deleteMany({
      user: auth.user.id,
    });

    return NextResponse.json(
      {
        message: "All chats deleted successfully.",
      },
      { status: 200 }
    );
  } catch (err) {
    return jsonError("Failed to delete chats.", 500, err?.message);
  }
}