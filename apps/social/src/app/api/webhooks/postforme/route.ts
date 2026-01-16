import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

/**
 * Post for Me webhook handler
 *
 * Receives notifications when social accounts are connected/updated.
 * This is the primary way accounts get synced when using Post for Me's
 * system credentials (where redirect_url_override doesn't work).
 */

interface PostForMeWebhookPayload {
  event_type: string;
  data: {
    id: string;
    platform: string;
    username?: string;
    user_id?: string;
    profile_photo_url?: string;
    external_id?: string;
    status?: string;
    created_at?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    // Verify webhook secret
    const webhookSecret = request.headers.get("Post-For-Me-Webhook-Secret");
    const expectedSecret = process.env.POSTFORME_WEBHOOK_SECRET;

    if (expectedSecret && webhookSecret !== expectedSecret) {
      console.error("Post for Me webhook: Invalid secret");
      return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
    }

    const payload: PostForMeWebhookPayload = await request.json();
    console.log("Post for Me webhook received:", payload.event_type, payload.data);

    switch (payload.event_type) {
      case "social.account.created":
        await handleAccountCreated(payload.data);
        break;

      case "social.account.updated":
        await handleAccountUpdated(payload.data);
        break;

      case "social.account.deleted":
        await handleAccountDeleted(payload.data);
        break;

      default:
        console.log(`Unhandled Post for Me event: ${payload.event_type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Post for Me webhook error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

async function handleAccountCreated(data: PostForMeWebhookPayload["data"]) {
  const { id, platform, username, external_id, created_at } = data;

  // external_id should be our userId
  if (!external_id) {
    console.error("Post for Me webhook: No external_id in account created event", data);
    return;
  }

  // Verify user exists and get default brand profile
  const user = await prisma.user.findUnique({
    where: { id: external_id },
    select: { id: true },
  });

  if (!user) {
    console.error(`Post for Me webhook: User not found for external_id: ${external_id}`);
    return;
  }

  // Get the user's default brand profile
  let defaultProfile = await prisma.brandProfile.findFirst({
    where: { userId: external_id, isDefault: true },
  });

  // If no default, get first profile
  if (!defaultProfile) {
    defaultProfile = await prisma.brandProfile.findFirst({
      where: { userId: external_id },
      orderBy: { createdAt: "asc" },
    });
  }

  if (!defaultProfile) {
    console.error(`Post for Me webhook: No brand profile for user: ${external_id}`);
    return;
  }

  // Check if account already exists for this user
  const existingAccount = await prisma.connectedAccount.findFirst({
    where: {
      userId: external_id,
      platform: platform,
    },
  });

  if (existingAccount) {
    // Update existing account
    await prisma.connectedAccount.update({
      where: { id: existingAccount.id },
      data: {
        platformUserId: id,
        platformUsername: username || `@${platform}_user`,
        connectedAt: created_at ? new Date(created_at) : new Date(),
      },
    });
  } else {
    // Create new account for default profile
    await prisma.connectedAccount.create({
      data: {
        userId: external_id,
        brandProfileId: defaultProfile.id,
        platform: platform,
        platformUserId: id,
        platformUsername: username || `@${platform}_user`,
        connectedAt: created_at ? new Date(created_at) : new Date(),
      },
    });
  }

  console.log(`Post for Me webhook: Connected ${platform} account for user ${external_id}`);
}

async function handleAccountUpdated(data: PostForMeWebhookPayload["data"]) {
  const { platform, username, external_id } = data;

  if (!external_id) {
    console.error("Post for Me webhook: No external_id in account updated event");
    return;
  }

  // Update the connected account if it exists
  await prisma.connectedAccount.updateMany({
    where: {
      userId: external_id,
      platform: platform,
    },
    data: {
      platformUsername: username || undefined,
    },
  });

  console.log(`Post for Me webhook: Updated ${platform} account for user ${external_id}`);
}

async function handleAccountDeleted(data: PostForMeWebhookPayload["data"]) {
  const { platform, external_id } = data;

  if (!external_id) {
    console.error("Post for Me webhook: No external_id in account deleted event");
    return;
  }

  // Delete the connected account
  await prisma.connectedAccount.deleteMany({
    where: {
      userId: external_id,
      platform: platform,
    },
  });

  console.log(`Post for Me webhook: Deleted ${platform} account for user ${external_id}`);
}
