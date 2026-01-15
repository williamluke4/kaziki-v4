import { NextRequest, NextResponse } from "next/server";

// API route to verify Tasks account credentials
// Called from Social signup page when user wants to link accounts

const TASKS_API_URL = process.env.TASKS_API_URL || "https://tasks.kaziki.app";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    // Call Tasks internal verify endpoint
    const response = await fetch(`${TASKS_API_URL}/api/internal/verify-credentials`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Invalid credentials" },
        { status: response.status }
      );
    }

    // Return Tasks user info (without sensitive data)
    return NextResponse.json({
      success: true,
      user: data.user,
    });
  } catch (error) {
    console.error("Error verifying Tasks account:", error);
    return NextResponse.json(
      { error: "Unable to verify account. Please try again." },
      { status: 500 }
    );
  }
}
