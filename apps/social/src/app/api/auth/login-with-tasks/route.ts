import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { SignJWT } from "jose";

const TASKS_API_URL = process.env.TASKS_API_URL || "https://tasks.kaziki.app";
const JWT_SECRET = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || "secret");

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

    // Verify credentials against Tasks app
    const verifyResponse = await fetch(`${TASKS_API_URL}/api/internal/verify-credentials`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({ email, password }),
    });

    const verifyData = await verifyResponse.json();

    if (!verifyResponse.ok) {
      return NextResponse.json(
        { error: verifyData.error || "Invalid credentials" },
        { status: 401 }
      );
    }

    const tasksUser = verifyData.user;

    // Check if there's already a Social user linked to this Tasks user
    let user = await prisma.user.findFirst({
      where: { linkedTasksUserId: tasksUser.id },
    });

    let isNewAccount = false;

    if (user) {
      // User already linked - sync password in case it changed
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: tasksUser.passwordHash,
        },
      });
    } else if (!user) {
      // Check if there's an existing user with the same email
      user = await prisma.user.findUnique({
        where: { email: tasksUser.email },
      });

      if (user) {
        // Update existing user to link with Tasks and sync password
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            linkedTasksUserId: tasksUser.id,
            linkedTasksOrgId: tasksUser.organisationId,
            linkedAt: new Date(),
            // Sync password from Tasks so user can log in normally
            passwordHash: tasksUser.passwordHash,
          },
        });
      } else {
        // Create new Social user linked to Tasks with their Tasks password
        user = await prisma.user.create({
          data: {
            email: tasksUser.email,
            name: tasksUser.name,
            // Use the actual password hash from Tasks instead of random
            passwordHash: tasksUser.passwordHash,
            status: "ACTIVE",
            creditBalance: 0,
            onboardingComplete: false,
            linkedTasksUserId: tasksUser.id,
            linkedTasksOrgId: tasksUser.organisationId,
            linkedAt: new Date(),
          },
        });

        isNewAccount = true;

        // Update Tasks user with Social link
        try {
          await fetch(`${TASKS_API_URL}/api/internal/link-social-user`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${process.env.INTERNAL_API_KEY}`,
            },
            body: JSON.stringify({
              tasksUserId: tasksUser.id,
              socialUserId: user.id,
            }),
          });
        } catch (linkError) {
          console.error("Failed to update Tasks user with Social link:", linkError);
        }
      }
    }

    // Generate a one-time login token (valid for 60 seconds)
    const loginToken = await new SignJWT({
      userId: user.id,
      email: user.email,
      type: "crossapp_login",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("60s")
      .sign(JWT_SECRET);

    // Set the login token in a cookie for the authorize function to verify
    const response = NextResponse.json({
      success: true,
      email: user.email,
      isNewAccount,
      redirect: isNewAccount ? "/onboarding" : "/dashboard",
    });

    // Set a short-lived cookie with the login token
    response.cookies.set("kaziki-crossapp-token", loginToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60, // 60 seconds
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login with Tasks error:", error);
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
