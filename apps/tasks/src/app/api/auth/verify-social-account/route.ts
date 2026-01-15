import { NextRequest, NextResponse } from "next/server";

// API route to verify Social account credentials
// Called from Tasks signup page when user wants to link accounts

const SOCIAL_API_URL = process.env.SOCIAL_API_URL || "https://social.kaziki.app";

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

    // Call Social internal verify endpoint
    const response = await fetch(`${SOCIAL_API_URL}/api/internal/verify-credentials`, {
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

    // Return Social user info (without sensitive data)
    return NextResponse.json({
      success: true,
      user: data.user,
    });
  } catch (error) {
    console.error("Error verifying Social account:", error);
    return NextResponse.json(
      { error: "Unable to verify account. Please try again." },
      { status: 500 }
    );
  }
}
