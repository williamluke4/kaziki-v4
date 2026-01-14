import { NextRequest, NextResponse } from "next/server";
import { createUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const user = await createUser(email, password, name);

    return NextResponse.json(
      { message: "User created successfully", userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);

    if (error instanceof Error && error.message === "Email already in use") {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }

    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Signup error details:", errorMessage);
    return NextResponse.json(
      { error: "Failed to create account", details: errorMessage },
      { status: 500 }
    );
  }
}
