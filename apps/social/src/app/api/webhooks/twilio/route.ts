import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import {
  sendWhatsAppMessage,
  parseWhatsAppCommand,
  formatPostsForWhatsApp,
} from "@/lib/twilio";

// Twilio sends form-urlencoded data
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const from = formData.get("From") as string; // whatsapp:+1234567890
    const body = formData.get("Body") as string;
    const numMedia = parseInt(formData.get("NumMedia") as string) || 0;
    const mediaUrl = formData.get("MediaUrl0") as string;

    // Extract phone number
    const phoneNumber = from.replace("whatsapp:", "");

    // Find user by WhatsApp number
    const user = await prisma.user.findFirst({
      where: { whatsappNumber: phoneNumber },
      include: { brandProfile: true },
    });

    if (!user) {
      // New user - send welcome message
      await sendWhatsAppMessage(
        phoneNumber,
        "Welcome to Kaziki Social! To get started, please set up your account at social.kaziki.app"
      );
      return NextResponse.json({ success: true });
    }

    // Check if user has media attached
    if (numMedia > 0 && mediaUrl) {
      // New upload via WhatsApp
      await handleMediaUpload(user.id, phoneNumber, mediaUrl);
      return NextResponse.json({ success: true });
    }

    // Parse command
    const command = parseWhatsAppCommand(body);

    // Get user's pending post
    const pendingPost = await prisma.post.findFirst({
      where: {
        userId: user.id,
        status: "pending",
      },
      orderBy: { createdAt: "desc" },
    });

    switch (command.command) {
      case "approve":
        if (!pendingPost) {
          await sendWhatsAppMessage(phoneNumber, "No pending posts to approve.");
          break;
        }
        await handleApprove(user.id, pendingPost.id, phoneNumber);
        break;

      case "edit":
        if (!pendingPost) {
          await sendWhatsAppMessage(phoneNumber, "No pending posts to edit.");
          break;
        }
        await sendWhatsAppMessage(
          phoneNumber,
          `Send the new caption for ${command.platform}. Current caption:\n\n${
            command.platform === "instagram"
              ? pendingPost.instagramCaption
              : command.platform === "facebook"
              ? pendingPost.facebookCaption
              : pendingPost.tiktokCaption
          }`
        );
        // Store edit state (in production, use Redis or similar)
        break;

      case "skip":
        await sendWhatsAppMessage(
          phoneNumber,
          "Reply with the platform number to skip:\n1️⃣ Instagram\n2️⃣ Facebook\n3️⃣ TikTok"
        );
        break;

      case "redo":
        if (!pendingPost) {
          await sendWhatsAppMessage(phoneNumber, "No pending posts to regenerate.");
          break;
        }
        await handleRegenerate(pendingPost.id, phoneNumber);
        break;

      default:
        await sendWhatsAppMessage(
          phoneNumber,
          "I didn't understand that. Reply with:\n✅ YES - approve & post\n1️⃣ 2️⃣ 3️⃣ - edit platform\nSKIP - remove platform\nREDO - regenerate all"
        );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}

async function handleMediaUpload(
  userId: string,
  phoneNumber: string,
  mediaUrl: string
) {
  // Download media and upload to R2
  // Then trigger processing
  await sendWhatsAppMessage(
    phoneNumber,
    "Got your photo! Processing now... I'll send you the posts in a moment."
  );

  // Trigger n8n workflow
  if (process.env.N8N_WEBHOOK_URL) {
    await fetch(`${process.env.N8N_WEBHOOK_URL}/whatsapp-upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({
        user_id: userId,
        phone_number: phoneNumber,
        media_url: mediaUrl,
      }),
    });
  }
}

async function handleApprove(
  userId: string,
  postId: string,
  phoneNumber: string
) {
  // Check balance and approve
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { creditBalance: true },
  });

  const post = await prisma.post.findUnique({
    where: { id: postId },
  });

  if (!post || !user) return;

  const cost = post.estimatedCost || 0.30;

  if (user.creditBalance.lessThan(cost)) {
    await sendWhatsAppMessage(
      phoneNumber,
      `Insufficient credits. You have $${user.creditBalance.toFixed(2)} but need $${cost}. Top up at social.kaziki.app/settings/billing`
    );
    return;
  }

  // Deduct credits and publish
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { creditBalance: { decrement: cost } },
    }),
    prisma.transaction.create({
      data: {
        userId,
        amount: -cost,
        type: "post",
        description: "WhatsApp post",
        postId,
      },
    }),
    prisma.post.update({
      where: { id: postId },
      data: { status: "publishing" },
    }),
  ]);

  await sendWhatsAppMessage(phoneNumber, "Publishing now...");

  // Trigger publish workflow
  if (process.env.N8N_WEBHOOK_URL) {
    await fetch(`${process.env.N8N_WEBHOOK_URL}/publish`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({ post_id: postId }),
    });
  }
}

async function handleRegenerate(postId: string, phoneNumber: string) {
  await sendWhatsAppMessage(phoneNumber, "Regenerating all posts...");

  // Trigger regenerate workflow
  if (process.env.N8N_WEBHOOK_URL) {
    await fetch(`${process.env.N8N_WEBHOOK_URL}/regenerate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify({
        post_id: postId,
        phone_number: phoneNumber,
      }),
    });
  }
}
