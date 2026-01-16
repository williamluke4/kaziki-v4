import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { uploadMedia, getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

/**
 * Internal API to process WhatsApp media uploads
 * Handles the flow: download from Twilio -> upload to storage -> call n8n for AI content
 */
export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { user_id, phone_number, media_url } = body;

    console.log(`[WhatsApp Process] Starting for user ${user_id}`);

    // 1. Fetch user data with default brand profile
    const user = await prisma.user.findUnique({
      where: { id: user_id },
      include: {
        brandProfiles: {
          where: { isDefault: true },
          take: 1,
        },
      },
    });

    if (!user) {
      console.error(`[WhatsApp Process] User not found: ${user_id}`);
      await sendWhatsAppMessage(phone_number, "Something went wrong. Please try again.");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get the default brand profile (or first one if no default)
    let brandProfile = user.brandProfiles[0];
    if (!brandProfile) {
      // Try to get any profile
      brandProfile = await prisma.brandProfile.findFirst({
        where: { userId: user_id },
        orderBy: { createdAt: "asc" },
      }) as typeof brandProfile;
    }

    if (!brandProfile) {
      console.error(`[WhatsApp Process] No brand profile found for user ${user_id}`);
      await sendWhatsAppMessage(phone_number, "Please set up your brand profile first at social.kaziki.app");
      return NextResponse.json({ error: "Brand profile required" }, { status: 400 });
    }

    // 2. Download media from Twilio
    console.log(`[WhatsApp Process] Downloading media from Twilio...`);
    const mediaResponse = await fetch(media_url, {
      headers: {
        Authorization: `Basic ${Buffer.from(
          `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
        ).toString("base64")}`,
      },
    });

    if (!mediaResponse.ok) {
      throw new Error(`Failed to download media from Twilio: ${mediaResponse.status}`);
    }

    const mediaBuffer = Buffer.from(await mediaResponse.arrayBuffer());
    const contentType = mediaResponse.headers.get("content-type") || "image/jpeg";
    const isVideo = contentType.startsWith("video/");
    const extension = isVideo ? "mp4" : "jpg";
    const fileName = `whatsapp-${Date.now()}.${extension}`;
    const mediaType = isVideo ? "video" : "image";

    console.log(`[WhatsApp Process] Downloaded media: ${contentType}, ${Math.round(mediaBuffer.length / 1024)}KB`);

    // 3. Upload to our storage
    const uploadResult = await uploadMedia(mediaBuffer, fileName, contentType, user_id);
    console.log(`[WhatsApp Process] Uploaded to storage: ${uploadResult.key}`);

    // 4. Create post record
    const post = await prisma.post.create({
      data: {
        userId: user_id,
        brandProfileId: brandProfile.id,
        mediaUrl: uploadResult.key,
        mediaType,
        status: "processing",
        estimatedCost: 0.25,
        instagramIncluded: true,
        facebookIncluded: true,
        tiktokIncluded: isVideo, // TikTok only for video
        linkedinIncluded: true,
        whatsappIncluded: true,
      },
    });

    console.log(`[WhatsApp Process] Created post: ${post.id}`);

    // 5. Call n8n webhook for AI processing (same as web uploads)
    const n8nPayload = {
      post_id: post.id,
      user_id,
      brand_profile_id: brandProfile.id,
      media_key: uploadResult.key,
      media_type: mediaType,
      user_context: null,
      tone: brandProfile.primaryTone || "broadly_appealing",
    };

    console.log(`[WhatsApp Process] Calling n8n workflow...`);

    const n8nResponse = await fetch("https://n8n.kaziki.app/webhook/process-upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(n8nPayload),
    });

    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text();
      console.error(`[WhatsApp Process] n8n webhook failed: ${n8nResponse.status} - ${errorText}`);
      throw new Error(`n8n webhook failed: ${n8nResponse.status}`);
    }

    const n8nResult = await n8nResponse.json();
    console.log(`[WhatsApp Process] n8n workflow completed:`, n8nResult);

    // 6. Fetch the updated post to get the generated content
    const updatedPost = await prisma.post.findUnique({ where: { id: post.id } });

    if (!updatedPost) {
      throw new Error("Post not found after processing");
    }

    // 7. Send preview back to WhatsApp
    const signedUrl = await getSignedMediaUrl(uploadResult.key, 3600);
    const userBalance = Number(user.creditBalance) || 0;
    const cost = 0.25;

    // Send image
    await sendWhatsAppWithMedia(phone_number, "Here's your photo:", signedUrl);

    // Format and send captions
    const formattedPosts = formatPostsForWhatsApp(
      {
        instagram: {
          caption: updatedPost.instagramCaption || "",
          hashtags: updatedPost.instagramHashtags as string[] || [],
        },
        facebook: {
          caption: updatedPost.facebookCaption || "",
          hashtags: updatedPost.facebookHashtags as string[] || [],
        },
        tiktok: isVideo ? {
          caption: updatedPost.tiktokCaption || "",
          hashtags: updatedPost.tiktokHashtags as string[] || [],
        } : undefined,
        linkedin: updatedPost.linkedinCaption ? {
          caption: updatedPost.linkedinCaption,
          hashtags: updatedPost.linkedinHashtags as string[] || [],
        } : undefined,
        whatsapp: updatedPost.whatsappMessage ? {
          message: updatedPost.whatsappMessage,
        } : undefined,
      },
      cost,
      userBalance
    );

    await sendWhatsAppMessage(phone_number, formattedPosts);
    console.log(`[WhatsApp Process] Sent preview to ${phone_number}`);

    return NextResponse.json({
      success: true,
      postId: post.id,
      n8nResult,
    });
  } catch (error) {
    console.error("[WhatsApp Process] Error:", error);

    // Try to notify user
    try {
      const { phone_number } = await request.json().catch(() => ({}));
      if (phone_number) {
        await sendWhatsAppMessage(
          phone_number,
          "Sorry, something went wrong processing your photo. Please try again."
        );
      }
    } catch {
      // Ignore
    }

    return NextResponse.json(
      { error: "Processing failed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
