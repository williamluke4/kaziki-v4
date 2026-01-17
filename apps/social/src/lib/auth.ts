import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare, hash } from "bcryptjs";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import prisma from "./db";
import { getKazikiSession } from "./kaziki-auth";

const JWT_SECRET = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || "secret");

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        // Special handling for Kaziki Tasks token-based auth
        if (credentials.password === '__KAZIKI_TOKEN_AUTH__') {
          // Verify the kaziki-token
          const kazikiSession = await getKazikiSession();

          if (!kazikiSession || kazikiSession.role !== 'admin') {
            throw new Error("Invalid Kaziki session");
          }

          // Find the Social user by email
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (!user) {
            throw new Error("User not found");
          }

          return {
            id: user.id,
            email: user.email!,
            name: user.name,
            role: user.role,
            onboardingComplete: user.onboardingComplete,
          };
        }

        // Special handling for cross-app login (Tasks -> Social)
        if (credentials.password === '__CROSSAPP_TOKEN_AUTH__') {
          try {
            // Get the cross-app login token from cookies
            const cookieStore = await cookies();
            const tokenCookie = cookieStore.get("kaziki-crossapp-token");

            if (!tokenCookie?.value) {
              throw new Error("Invalid cross-app login");
            }

            // Verify the token
            const { payload } = await jwtVerify(tokenCookie.value, JWT_SECRET);

            if (payload.type !== "crossapp_login" || payload.email !== credentials.email) {
              throw new Error("Invalid cross-app login");
            }

            // Find the user
            const user = await prisma.user.findUnique({
              where: { email: credentials.email },
            });

            if (!user) {
              throw new Error("User not found");
            }

            return {
              id: user.id,
              email: user.email!,
              name: user.name,
              role: user.role,
              onboardingComplete: user.onboardingComplete,
            };
          } catch {
            throw new Error("Invalid cross-app login");
          }
        }

        // Special handling for unified login (redirect from unified-login page)
        if (credentials.password === '__UNIFIED_TOKEN_AUTH__') {
          // Find the user by email - token was already verified by the unified-login API
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (!user) {
            throw new Error("User not found");
          }

          return {
            id: user.id,
            email: user.email!,
            name: user.name,
            role: user.role,
            onboardingComplete: user.onboardingComplete,
          };
        }

        // Standard password-based auth
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.passwordHash) {
          throw new Error("Invalid email or password");
        }

        const isValid = await compare(credentials.password, user.passwordHash);

        if (!isValid) {
          throw new Error("Invalid email or password");
        }

        return {
          id: user.id,
          email: user.email!, // Email is guaranteed to exist for credentials login
          name: user.name,
          role: user.role,
          onboardingComplete: user.onboardingComplete,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.onboardingComplete = user.onboardingComplete;
      }

      // Handle session updates (e.g., after onboarding)
      if (trigger === "update" && session) {
        token.onboardingComplete = session.onboardingComplete;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.onboardingComplete = token.onboardingComplete as boolean;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    newUser: "/onboarding",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Hash a password for storage
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

/**
 * Create a new user
 */
export async function createUser(
  email: string,
  password: string,
  name?: string
): Promise<{ id: string; email: string }> {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("Email already in use");
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      status: "ACTIVE", // Web signups are immediately active (still need credits though)
      creditBalance: 0, // No free credits
    },
    select: {
      id: true,
      email: true,
    },
  });

  return { id: user.id, email: user.email! };
}

/**
 * Get user by ID
 */
export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      brandProfiles: true,
      connectedAccounts: true,
    },
  });
}

/**
 * Check if user has completed onboarding
 */
export async function checkOnboardingStatus(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { onboardingComplete: true },
  });
  return user?.onboardingComplete ?? false;
}

/**
 * Mark user onboarding as complete
 */
export async function completeOnboarding(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { onboardingComplete: true },
  });
}
