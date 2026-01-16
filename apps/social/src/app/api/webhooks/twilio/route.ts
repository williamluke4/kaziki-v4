import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import {
  sendWhatsAppMessage,
  sendWhatsAppWithMedia,
  parseWhatsAppCommand,
  formatPostsForWhatsApp,
} from "@/lib/twilio";
import {
  handleNewUser,
  handleOnboarding,
  handleAwaitingSetup,
  handleAccountCommand,
  checkCredits,
  setConversationState,
  clearConversationState,
} from "@/lib/whatsapp-conversation";
import { PRICING } from "@/lib/pricing";

// Twilio sends form-urlencoded data
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const from = formData.get("From") as string; // whatsapp:+1234567890
    const body = formData.get("Body") as string;
    const numMedia = parseInt(formData.get("NumMedia") as string) || 0;
    const mediaUrl = formData.get("MediaUrl0") as string;

    // Extract phone number (this is our user identifier)
    const phoneNumber = from.replace("whatsapp:", "");

    // Find user by WhatsApp number
    const userWithProfiles = await prisma.user.findUnique({
      where: { whatsappNumber: phoneNumber },
      include: {
        brandProfiles: {
          select: {
            id: true,
            businessName: true,
            description: true,
            primaryTone: true,
            toneModifiers: true,
            noGoTopics: true,
          },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
        connectedAccounts: {
          select: { platform: true },
        },
      },
    });

    // Transform to expected format with single brandProfile
    const user = userWithProfiles ? {
      ...userWithProfiles,
      brandProfile: userWithProfiles.brandProfiles[0] || null,
    } : null;

    // ============================================
    // NEW USER - Start onboarding
    // ============================================
    if (!user) {
      await handleNewUser(phoneNumber);
      return NextResponse.json({ success: true });
    }

    // ============================================
    // USER IN ONBOARDING - Continue flow
    // ============================================
    if (user.status === "ONBOARDING") {
      await handleOnboarding(user, body || "");
      return NextResponse.json({ success: true });
    }

    // ============================================
    // CHECK FOR ACCOUNT COMMANDS (work in any state)
    // ============================================
    const handledCommand = await handleAccountCommand(user, body || "");
    if (handledCommand) {
      return NextResponse.json({ success: true });
    }

    // ============================================
    // USER AWAITING SETUP - Needs credits
    // ============================================
    if (user.status === "AWAITING_SETUP") {
      // Check if they now have credits
      if (Number(user.creditBalance) > 0) {
        // Upgrade status to ACTIVE
        await prisma.user.update({
          where: { id: user.id },
          data: { status: "ACTIVE" },
        });
        // Continue to handle their message below
      } else {
        // Still need to add credits
        await handleAwaitingSetup(user);
        return NextResponse.json({ success: true });
      }
    }

    // ============================================
    // ACTIVE USER - Handle conversation state
    // ============================================

    // Handle based on current conversation state
    switch (user.conversationState) {
      case "EDITING_CAPTION":
        await handleCaptionEdit(user, body || "");
        return NextResponse.json({ success: true });

      case "SELECTING_SKIP":
        await handleSkipSelection(user, body || "");
        return NextResponse.json({ success: true });

      case "AWAITING_APPROVAL":
        // User might be responding to a post preview
        const command = parseWhatsAppCommand(body || "");
        if (command.command !== "unknown") {
          await handlePostCommand(user, command, phoneNumber);
          return NextResponse.json({ success: true });
        }
        break;

      default:
        // IDLE state - check for media upload or commands
        break;
    }

    // ============================================
    // MEDIA UPLOAD - Create new post
    // ============================================
    if (numMedia > 0 && mediaUrl) {
      // Check credits before processing
      const hasCredits = await checkCredits(user, 1);
      if (!hasCredits) {
        return NextResponse.json({ success: true });
      }

      await handleMediaUpload(user.id, phoneNumber, mediaUrl);
      return NextResponse.json({ success: true });
    }

    // ============================================
    // COMMAND PARSING (when IDLE)
    // ============================================
    const command = parseWhatsAppCommand(body || "");

    // Get user's pending post (if any)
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
          await sendWhatsAppMessage(
            phoneNumber,
            "No pending posts to approve. Send me a photo to create one!"
          );
          break;
        }
        await handleApprove(user.id, pendingPost.id, phoneNumber, user.connectedAccounts.length > 0);
        break;

      case "edit":
        if (!pendingPost) {
          await sendWhatsAppMessage(
            phoneNumber,
            "No pending posts to edit. Send me a photo to create one!"
          );
          break;
        }
        await handleEditRequest(user, pendingPost, command.platform!, phoneNumber);
        break;

      case "skip":
        if (!pendingPost) {
          await sendWhatsAppMessage(phoneNumber, "No pending posts.");
          break;
        }
        await setConversationState(user.id, "SELECTING_SKIP", {
          pendingPostId: pendingPost.id,
        });
        await sendWhatsAppMessage(
          phoneNumber,
          "Reply with the platform number to skip:\n1️⃣ Instagram\n2️⃣ Facebook\n3️⃣ TikTok\n4️⃣ LinkedIn\n5️⃣ WhatsApp"
        );
        break;

      case "redo":
        if (!pendingPost) {
          await sendWhatsAppMessage(
            phoneNumber,
            "No pending posts to regenerate. Send me a photo to create one!"
          );
          break;
        }
        await handleRegenerate(pendingPost.id, phoneNumber);
        break;

      default:
        // Unknown command - send help
        await sendWhatsAppMessage(
          phoneNumber,
          `I didn't understand that.

📸 Send a photo to create posts

Or reply with:
• HELP - see all commands
• CREDITS - check balance
• LOGIN - access dashboard`
        );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}

// ============================================
// HANDLER FUNCTIONS
// ============================================

async function handleMediaUpload(
  userId: string,
  phoneNumber: string,
  mediaUrl: string
) {
  await sendWhatsAppMessage(
    phoneNumber,
    "📸 Got it! Creating your posts now...\n\nThis usually takes about 30 seconds."
  );

  // Update conversation state
  await setConversationState(userId, "AWAITING_APPROVAL");

  // Trigger internal WhatsApp processing API
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  fetch(`${baseUrl}/api/internal/whatsapp-process`, {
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
  }).catch(console.error);
}

async function handleApprove(
  userId: string,
  postId: string,
  phoneNumber: string,
  hasConnectedAccounts: boolean
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { creditBalance: true },
  });

  const post = await prisma.post.findUnique({
    where: { id: postId },
  });

  if (!post || !user) return;

  const cost = Number(post.estimatedCost) || PRICING.POST_PRICE;

  if (Number(user.creditBalance) < cost) {
    await sendWhatsAppMessage(
      phoneNumber,
      `Insufficient credits. You have ${Number(user.creditBalance).toFixed(0)} but need ${cost}.\n\nType LOGIN to add more credits.`
    );
    return;
  }

  // Deduct credits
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
        description: "Post created via WhatsApp",
        postId,
      },
    }),
  ]);

  // Check if user has connected accounts for auto-publishing
  if (hasConnectedAccounts) {
    await prisma.post.update({
      where: { id: postId },
      data: { status: "publishing" },
    });

    await sendWhatsAppMessage(phoneNumber, "🚀 Publishing now...");

    // Trigger publish workflow
    if (process.env.N8N_WEBHOOK_URL) {
      fetch(`${process.env.N8N_WEBHOOK_URL}/publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
        },
        body: JSON.stringify({ post_id: postId }),
      }).catch(console.error);
    }
  } else {
    // No connected accounts - mark as approved (user will copy/paste)
    await prisma.post.update({
      where: { id: postId },
      data: { status: "approved" },
    });

    // Get the new balance
    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { creditBalance: true },
    });

    await sendWhatsAppMessage(
      phoneNumber,
      `✅ Post approved!

Your captions are ready to copy & paste.

💳 Remaining credits: ${Number(updatedUser?.creditBalance || 0).toFixed(0)}

💡 To auto-publish next time, connect your social accounts by typing LOGIN.`
    );
  }

  // Clear conversation state
  await clearConversationState(userId);
}

async function handleEditRequest(
  user: any,
  post: any,
  platform: string,
  phoneNumber: string
) {
  // Get current caption for the platform
  const currentCaption =
    platform === "instagram"
      ? post.instagramCaption
      : platform === "facebook"
        ? post.facebookCaption
        : platform === "tiktok"
          ? post.tiktokCaption
          : platform === "linkedin"
            ? post.linkedinCaption
            : platform === "whatsapp"
              ? post.whatsappMessage
              : "";

  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);

  // Set conversation state to editing
  await setConversationState(user.id, "EDITING_CAPTION", {
    pendingPostId: post.id,
    editingPlatform: platform,
  });

  await sendWhatsAppMessage(
    phoneNumber,
    `✏️ *Editing ${platformName}*

Current caption:
${currentCaption || "(empty)"}

Send the new caption you'd like to use:`
  );
}

async function handleCaptionEdit(user: any, newCaption: string) {
  const phoneNumber = user.whatsappNumber!;

  if (!user.pendingPostId || !user.editingPlatform) {
    await clearConversationState(user.id);
    await sendWhatsAppMessage(
      phoneNumber,
      "Something went wrong. Please try again."
    );
    return;
  }

  // Update the caption for the specific platform
  const platform = user.editingPlatform;
  const updateData: any = {};

  if (platform === "instagram") {
    updateData.instagramCaption = newCaption;
  } else if (platform === "facebook") {
    updateData.facebookCaption = newCaption;
  } else if (platform === "tiktok") {
    updateData.tiktokCaption = newCaption;
  } else if (platform === "linkedin") {
    updateData.linkedinCaption = newCaption;
  } else if (platform === "whatsapp") {
    updateData.whatsappMessage = newCaption;
  }

  await prisma.post.update({
    where: { id: user.pendingPostId },
    data: updateData,
  });

  // Clear editing state but stay in approval mode
  await setConversationState(user.id, "AWAITING_APPROVAL", {
    pendingPostId: user.pendingPostId,
  });

  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);

  await sendWhatsAppMessage(
    phoneNumber,
    `✅ ${platformName} caption updated!

Reply:
✅ YES - approve post
1️⃣-5️⃣ - edit another platform
🔄 REDO - regenerate all`
  );
}

async function handleSkipSelection(user: any, input: string) {
  const phoneNumber = user.whatsappNumber!;
  const platformMap: Record<string, string> = {
    "1": "instagram",
    "2": "facebook",
    "3": "tiktok",
    "4": "linkedin",
    "5": "whatsapp",
  };

  const platform = platformMap[input.trim()];

  if (!platform || !user.pendingPostId) {
    await clearConversationState(user.id);
    await sendWhatsAppMessage(
      phoneNumber,
      "Invalid selection. Please send a photo to start again."
    );
    return;
  }

  // Update the post to exclude this platform
  const updateData: any = {};
  if (platform === "instagram") updateData.instagramIncluded = false;
  else if (platform === "facebook") updateData.facebookIncluded = false;
  else if (platform === "tiktok") updateData.tiktokIncluded = false;
  else if (platform === "linkedin") updateData.linkedinIncluded = false;
  else if (platform === "whatsapp") updateData.whatsappIncluded = false;

  await prisma.post.update({
    where: { id: user.pendingPostId },
    data: updateData,
  });

  // Go back to approval state
  await setConversationState(user.id, "AWAITING_APPROVAL", {
    pendingPostId: user.pendingPostId,
  });

  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);

  await sendWhatsAppMessage(
    phoneNumber,
    `✅ ${platformName} will be skipped.

Reply:
✅ YES - approve post
SKIP - skip another platform`
  );
}

async function handlePostCommand(
  user: any,
  command: ReturnType<typeof parseWhatsAppCommand>,
  phoneNumber: string
) {
  const pendingPost = await prisma.post.findFirst({
    where: {
      userId: user.id,
      status: "pending",
    },
    orderBy: { createdAt: "desc" },
  });

  if (!pendingPost) {
    await clearConversationState(user.id);
    await sendWhatsAppMessage(
      phoneNumber,
      "No pending posts. Send me a photo to create one!"
    );
    return;
  }

  switch (command.command) {
    case "approve":
      await handleApprove(
        user.id,
        pendingPost.id,
        phoneNumber,
        user.connectedAccounts?.length > 0
      );
      break;

    case "edit":
      await handleEditRequest(user, pendingPost, command.platform!, phoneNumber);
      break;

    case "skip":
      await setConversationState(user.id, "SELECTING_SKIP", {
        pendingPostId: pendingPost.id,
      });
      await sendWhatsAppMessage(
        phoneNumber,
        "Reply with the platform number to skip:\n1️⃣ Instagram\n2️⃣ Facebook\n3️⃣ TikTok\n4️⃣ LinkedIn\n5️⃣ WhatsApp"
      );
      break;

    case "redo":
      await handleRegenerate(pendingPost.id, phoneNumber);
      break;
  }
}

async function handleRegenerate(postId: string, phoneNumber: string) {
  await sendWhatsAppMessage(phoneNumber, "🔄 Regenerating all posts...");

  // Get post data for regeneration
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      userId: true,
      mediaUrl: true,
      mediaType: true,
      userContext: true,
      instagramIncluded: true,
      facebookIncluded: true,
      tiktokIncluded: true,
      linkedinIncluded: true,
      whatsappIncluded: true,
    },
  });

  if (!post) {
    await sendWhatsAppMessage(phoneNumber, "Post not found. Please try again.");
    return;
  }

  // Update post status
  await prisma.post.update({
    where: { id: postId },
    data: { status: "processing" },
  });

  // Trigger internal processing API
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  fetch(`${baseUrl}/api/internal/process`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
    },
    body: JSON.stringify({
      post_id: postId,
      user_id: post.userId,
      media_key: post.mediaUrl,
      media_type: post.mediaType,
      user_context: post.userContext,
      phone_number: phoneNumber,
      platforms: {
        instagram: post.instagramIncluded,
        facebook: post.facebookIncluded,
        tiktok: post.tiktokIncluded,
        linkedin: post.linkedinIncluded,
        whatsapp: post.whatsappIncluded,
      },
    }),
  }).catch(console.error);
}
