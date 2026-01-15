import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { generatePosts, reviewPosts, BrandContext } from "@/lib/claude";
import { uploadMedia, getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

/**
 * Internal API to process WhatsApp media uploads
 * Handles the flow: download from Twilio -> upload to storage -> generate AI content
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

    // 1. Fetch user data
    const user = await prisma.user.findUnique({
      where: { id: user_id },
      include: { brandProfile: true },
    });

    if (!user) {
      console.error(`[WhatsApp Process] User not found: ${user_id}`);
      await sendWhatsAppMessage(phone_number, "Something went wrong. Please try again.");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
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

    console.log(`[WhatsApp Process] Downloaded media: ${contentType}, ${Math.round(mediaBuffer.length / 1024)}KB`);

    // 3. Upload to our storage
    const uploadResult = await uploadMedia(mediaBuffer, fileName, contentType, user_id);
    console.log(`[WhatsApp Process] Uploaded to storage: ${uploadResult.key}`);

    // 4. Create post record
    const post = await prisma.post.create({
      data: {
        userId: user_id,
        mediaUrl: uploadResult.key,
        mediaType: isVideo ? "video" : "image",
        status: "processing",
        estimatedCost: 0.25,
        instagramIncluded: true,
        facebookIncluded: true,
        tiktokIncluded: true,
        linkedinIncluded: true,
        whatsappIncluded: true,
      },
    });

    console.log(`[WhatsApp Process] Created post: ${post.id}`);

    // 5. Convert to base64 for Claude
    const imageBase64 = mediaBuffer.toString("base64");

    // 6. Build brand context
    const brandContext: BrandContext | null = user.brandProfile
      ? {
          businessName: user.brandProfile.businessName || undefined,
          description: user.brandProfile.description || undefined,
          location: user.brandProfile.location || undefined,
          industry: user.brandProfile.industry || undefined,
          primaryTone: user.brandProfile.primaryTone || "broadly_appealing",
          toneModifiers: user.brandProfile.toneModifiers || [],
          languages: user.brandProfile.languages || [],
          languageStyle: user.brandProfile.languageStyle || undefined,
          noGoTopics: user.brandProfile.noGoTopics || [],
          learnedPhrases: user.brandProfile.learnedPhrases || [],
          learnedHashtags: user.brandProfile.learnedHashtags || [],
          emojiStyle: user.brandProfile.emojiStyle || undefined,
        }
      : null;

    console.log(`[WhatsApp Process] Brand context: ${brandContext?.primaryTone || "broadly appealing"}`);

    // 7. Generate posts using Claude
    console.log(`[WhatsApp Process] Calling Claude for content generation...`);
    const generatedPosts = await generatePosts(imageBase64, brandContext);
    console.log(`[WhatsApp Process] Generated posts`);

    // 8. Review posts
    console.log(`[WhatsApp Process] Calling Claude for quality review...`);
    const reviewedPosts = await reviewPosts(imageBase64, generatedPosts, brandContext);
    console.log(`[WhatsApp Process] Review complete`);

    // 9. Update the post with generated content
    await prisma.post.update({
      where: { id: post.id },
      data: {
        status: "pending",
        imageAnalysis: generatedPosts.imageAnalysis,
        instagramCaption: reviewedPosts.instagram?.caption || generatedPosts.instagram.caption,
        instagramHashtags: reviewedPosts.instagram?.hashtags || generatedPosts.instagram.hashtags,
        facebookCaption: reviewedPosts.facebook?.caption || generatedPosts.facebook.caption,
        facebookHashtags: reviewedPosts.facebook?.hashtags || generatedPosts.facebook.hashtags,
        tiktokCaption: reviewedPosts.tiktok?.caption || generatedPosts.tiktok?.caption,
        tiktokHashtags: reviewedPosts.tiktok?.hashtags || generatedPosts.tiktok?.hashtags,
        linkedinCaption: (reviewedPosts as any).linkedin?.caption || generatedPosts.linkedin?.caption,
        linkedinHashtags: (reviewedPosts as any).linkedin?.hashtags || generatedPosts.linkedin?.hashtags,
        whatsappMessage: (reviewedPosts as any).whatsapp?.message || generatedPosts.whatsapp?.message,
      },
    });

    console.log(`[WhatsApp Process] Post updated with generated content`);

    // 10. Send preview back to WhatsApp
    const signedUrl = await getSignedMediaUrl(uploadResult.key, 3600);
    const userBalance = Number(user.creditBalance) || 0;
    const cost = 0.25;

    // Send image
    await sendWhatsAppWithMedia(phone_number, "Here's what I've created:", signedUrl);

    // Format and send captions
    // Build posts object with required fields first, then conditionally add optional platforms
    const postsForWhatsApp: Parameters<typeof formatPostsForWhatsApp>[0] = {
      instagram: {
        caption: reviewedPosts.instagram?.caption || generatedPosts.instagram.caption,
        hashtags: reviewedPosts.instagram?.hashtags || generatedPosts.instagram.hashtags,
      },
      facebook: {
        caption: reviewedPosts.facebook?.caption || generatedPosts.facebook.caption,
        hashtags: reviewedPosts.facebook?.hashtags || generatedPosts.facebook.hashtags,
      },
    };

    if (generatedPosts.tiktok) {
      postsForWhatsApp.tiktok = {
        caption: reviewedPosts.tiktok?.caption || generatedPosts.tiktok.caption,
        hashtags: reviewedPosts.tiktok?.hashtags || generatedPosts.tiktok.hashtags,
      };
    }

    if (generatedPosts.linkedin) {
      postsForWhatsApp.linkedin = {
        caption: (reviewedPosts as any).linkedin?.caption || generatedPosts.linkedin.caption,
        hashtags: (reviewedPosts as any).linkedin?.hashtags || generatedPosts.linkedin.hashtags,
      };
    }

    if (generatedPosts.whatsapp) {
      postsForWhatsApp.whatsapp = {
        message: (reviewedPosts as any).whatsapp?.message || generatedPosts.whatsapp.message,
      };
    }

    const formattedPosts = formatPostsForWhatsApp(postsForWhatsApp, cost, userBalance);

    await sendWhatsAppMessage(phone_number, formattedPosts);
    console.log(`[WhatsApp Process] Sent preview to ${phone_number}`);

    return NextResponse.json({
      success: true,
      postId: post.id,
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
