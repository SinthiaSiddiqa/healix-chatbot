import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import connectDB from "@/lib/dbConfig";
import User from "@/models/user.model";

const JWT_SECRET = process.env.JWT_SECRET;

function cleanToken(value) {
  if (!value) return null;

  let token = String(value).trim();

  if (!token || token === "undefined" || token === "null") {
    return null;
  }

  // Remove wrapping quotes if localStorage stored JSON.stringify(token)
  if (
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("'") && token.endsWith("'"))
  ) {
    token = token.slice(1, -1).trim();
  }

  // If someone stored { token: "..." } by mistake
  if (token.startsWith("{") && token.endsWith("}")) {
    try {
      const parsed = JSON.parse(token);
      token = parsed?.token || parsed?.accessToken || parsed?.jwt || "";
    } catch {
      return null;
    }
  }

  token = String(token).trim();

  if (!token || token === "undefined" || token === "null") {
    return null;
  }

  // Basic JWT shape check: header.payload.signature
  if (token.split(".").length !== 3) {
    return null;
  }

  return token;
}

// Read token from:
// 1) Authorization: Bearer <token>
// 2) cookie: token=<token>
function getTokenFromRequest(req) {
  const auth = req.headers.get("authorization") || "";

  if (auth.toLowerCase().startsWith("bearer ")) {
    return cleanToken(auth.slice(7));
  }

  const cookie = req.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)token=([^;]+)/);

  if (match?.[1]) {
    return cleanToken(decodeURIComponent(match[1]));
  }

  return null;
}

export async function requireAuth(req) {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return {
        ok: false,
        res: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }

    if (!JWT_SECRET) {
      return {
        ok: false,
        res: NextResponse.json(
          { error: "Server misconfigured: JWT_SECRET missing" },
          { status: 500 }
        ),
      };
    }

    let payload;

    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return {
        ok: false,
        res: NextResponse.json({ error: "Invalid token" }, { status: 401 }),
      };
    }

    if (!payload?.sub) {
      return {
        ok: false,
        res: NextResponse.json(
          { error: "Invalid token payload" },
          { status: 401 }
        ),
      };
    }

    await connectDB();

    const user = await User.findById(payload.sub)
      .select("name email role status isVerified")
      .lean();

    if (!user) {
      return {
        ok: false,
        res: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }

    if (user.status !== "active") {
      return {
        ok: false,
        res: NextResponse.json({ error: "User is inactive" }, { status: 403 }),
      };
    }

    return {
      ok: true,
      token,
      payload,
      user: {
        id: String(user._id),
        name: user.name || "",
        email: user.email,
        role: user.role,
        status: user.status,
        isVerified: Boolean(user.isVerified),
      },
    };
  } catch (err) {
    return {
      ok: false,
      res: NextResponse.json(
        { error: "Auth check failed", details: err?.message || String(err) },
        { status: 500 }
      ),
    };
  }
}

export function requireAdmin(authResult) {
  if (!authResult?.ok) return authResult;

  if (!["super_admin", "admin"].includes(authResult.user?.role)) {
    return {
      ok: false,
      res: NextResponse.json(
        { error: "Forbidden (admin or super_admin only)" },
        { status: 403 }
      ),
    };
  }

  return authResult;
}

export function requireSuperAdmin(authResult) {
  if (!authResult?.ok) return authResult;

  if (authResult.user?.role !== "super_admin") {
    return {
      ok: false,
      res: NextResponse.json(
        { error: "Forbidden (super_admin only)" },
        { status: 403 }
      ),
    };
  }

  return authResult;
}