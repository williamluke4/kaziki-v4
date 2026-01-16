import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { generatePosts, reviewPosts, BrandContext } from "@/lib/claude";
import { getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

/**
 * Internal API to process uploads and generate AI content
 * Called after upload to generate captions for all platforms
 */
export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { post_id, user_id, brand_profile_id, media_key, tone, user_context, platforms, phone_number } = body;

    console.log(`[Process] Starting processing for post ${post_id}`);

    // 1. Fetch the post, user, and brand profile data
    const [post, user, brandProfile] = await Promise.all([
      prisma.post.findUnique({ where: { id: post_id } }),
      prisma.user.findUnique({ where: { id: user_id } }),
      brand_profile_id
        ? prisma.brandProfile.findUnique({ where: { id: brand_profile_id } })
        : null,
    ]);

    if (!post || !user) {
      console.error(`[Process] Post or user not found: post=${post_id}, user=${user_id}`);
      return NextResponse.json({ error: "Post or user not found" }, { status: 404 });
    }

    // 2. Get signed URL for the media
    const signedUrl = await getSignedMediaUrl(media_key, 3600);
    console.log(`[Process] Got signed URL for media`);

    // 3. Fetch the image and convert to base64
    const imageResponse = await fetch(signedUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to fetch image: ${imageResponse.status}`);
    }
    const imageBuffer = await imageResponse.arrayBuffer();
    const imageBase64 = Buffer.from(imageBuffer).toString("base64");
    console.log(`[Process] Fetched and encoded image (${Math.round(imageBuffer.byteLength / 1024)}KB)`);

    // 4. Build brand context from the specific brand profile
    const brandContext: BrandContext | null = brandProfile
      ? {
          businessName: brandProfile.businessName || undefined,
          description: brandProfile.description || undefined,
          location: brandProfile.location || undefined,
          industry: brandProfile.industry || undefined,
          primaryTone: tone || brandProfile.primaryTone || "broadly_appealing",
          toneModifiers: brandProfile.toneModifiers || [],
          languages: brandProfile.languages || [],
          languageStyle: brandProfile.languageStyle || undefined,
          noGoTopics: brandProfile.noGoTopics || [],
          learnedPhrases: brandProfile.learnedPhrases || [],
          learnedHashtags: brandProfile.learnedHashtags || [],
          emojiStyle: brandProfile.emojiStyle || undefined,
        }
      : tone && tone !== "broadly_appealing"
        ? { primaryTone: tone }
        : null;

    // Add user context if provided
    if (user_context && brandContext) {
      (brandContext as any).userContext = user_context;
    }

    console.log(`[Process] Brand context: ${brandContext ? brandContext.primaryTone : "none (broadly appealing)"}`);

    // 5. Generate posts using Claude
    console.log(`[Process] Calling Claude for content generation...`);
    const generatedPosts = await generatePosts(imageBase64, brandContext);
    console.log(`[Process] Generated posts, image analysis: "${generatedPosts.imageAnalysis?.substring(0, 50)}..."`);

    // 6. Review posts (optional quality check)
    console.log(`[Process] Calling Claude for quality review...`);
    const reviewedPosts = await reviewPosts(imageBase64, generatedPosts, brandContext);
    console.log(`[Process] Review complete`);

    // 7. Update the post with generated content
    const updateData: any = {
      status: "pending",
      imageAnalysis: generatedPosts.imageAnalysis,
    };

    // Instagram
    if (platforms?.instagram !== false) {
      updateData.instagramCaption = reviewedPosts.instagram?.caption || generatedPosts.instagram.caption;
      updateData.instagramHashtags = reviewedPosts.instagram?.hashtags || generatedPosts.instagram.hashtags;
    }

    // Facebook
    if (platforms?.facebook !== false) {
      updateData.facebookCaption = reviewedPosts.facebook?.caption || generatedPosts.facebook.caption;
      updateData.facebookHashtags = reviewedPosts.facebook?.hashtags || generatedPosts.facebook.hashtags;
    }

    // TikTok (video only)
    if (platforms?.tiktok !== false && generatedPosts.tiktok) {
      updateData.tiktokCaption = reviewedPosts.tiktok?.caption || generatedPosts.tiktok?.caption;
      updateData.tiktokHashtags = reviewedPosts.tiktok?.hashtags || generatedPosts.tiktok?.hashtags;
    }

    // LinkedIn
    if (platforms?.linkedin !== false && generatedPosts.linkedin) {
      updateData.linkedinCaption = (reviewedPosts as any).linkedin?.caption || generatedPosts.linkedin.caption;
      updateData.linkedinHashtags = (reviewedPosts as any).linkedin?.hashtags || generatedPosts.linkedin.hashtags;
    }

    // WhatsApp
    if (platforms?.whatsapp !== false && generatedPosts.whatsapp) {
      updateData.whatsappMessage = (reviewedPosts as any).whatsapp?.message || generatedPosts.whatsapp.message;
    }

    await prisma.post.update({
      where: { id: post_id },
      data: updateData,
    });

    console.log(`[Process] Post updated with generated content`);

    // 8. If this came from WhatsApp, send preview back
    if (phone_number) {
      try {
        const userBalance = Number(user.creditBalance) || 0;
        const cost = Number(post.estimatedCost) || 0.25;

        // Send image preview
        await sendWhatsAppWithMedia(phone_number, "Here's your photo:", signedUrl);

        // Format and send captions
        const formattedPosts = formatPostsForWhatsApp(
          {
            instagram: {
              caption: updateData.instagramCaption || "",
              hashtags: updateData.instagramHashtags || [],
            },
            facebook: {
              caption: updateData.facebookCaption || "",
              hashtags: updateData.facebookHashtags || [],
            },
            tiktok: {
              caption: updateData.tiktokCaption || "",
              hashtags: updateData.tiktokHashtags || [],
            },
            linkedin: updateData.linkedinCaption
              ? {
                  caption: updateData.linkedinCaption,
                  hashtags: updateData.linkedinHashtags || [],
                }
              : undefined,
            whatsapp: updateData.whatsappMessage
              ? { message: updateData.whatsappMessage }
              : undefined,
          },
          cost,
          userBalance
        );

        await sendWhatsAppMessage(phone_number, formattedPosts);
        console.log(`[Process] Sent WhatsApp preview to ${phone_number}`);
      } catch (whatsappError) {
        console.error(`[Process] Failed to send WhatsApp preview:`, whatsappError);
        // Don't fail the whole process if WhatsApp fails
      }
    }

    return NextResponse.json({
      success: true,
      postId: post_id,
      imageAnalysis: generatedPosts.imageAnalysis,
    });
  } catch (error) {
    console.error("[Process] Error processing upload:", error);

    // Try to update post status to failed
    try {
      const { post_id } = await request.json().catch(() => ({}));
      if (post_id) {
        await prisma.post.update({
          where: { id: post_id },
          data: { status: "failed" },
        });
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
