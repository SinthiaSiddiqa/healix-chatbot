import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/dbConfig";
import User from "@/models/user.model";

const JWT_SECRET = process.env.JWT_SECRET;

function jsonError(message, status = 400, details) {
  const payload = { error: message };

  if (details) {
    payload.details = details;
  }

  return NextResponse.json(payload, { status });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => null);

    const name = body?.name?.trim?.();
    const email = body?.email?.toLowerCase?.().trim?.();
    const password = body?.password;

    if (!name || !email || !password) {
      return jsonError("Name, email, and password are required.", 400);
    }

    if (name.length < 2) {
      return jsonError("Name must be at least 2 characters long.", 400);
    }

    if (!isValidEmail(email)) {
      return jsonError("Invalid email format.", 400);
    }

    if (password.length < 6) {
      return jsonError("Password must be at least 6 characters long.", 400);
    }

    if (!JWT_SECRET) {
      return jsonError("Server misconfigured: JWT_SECRET is missing.", 500);
    }

    await connectDB();

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return jsonError("User already exists with this email.", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "customer",
      status: "active",
    });

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return NextResponse.json(
      {
        message: "Registration successful.",
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          isVerified: user.isVerified,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err?.code === 11000) {
      return jsonError("User already exists with this email.", 409);
    }

    return jsonError("Registration failed.", 500, err?.message);
  }
}