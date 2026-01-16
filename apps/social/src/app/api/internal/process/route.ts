import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";
import { getPrompt } from "@/lib/prompts";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

interface GeneratedPosts {
  imageAnalysis?: string;
  instagram?: { caption: string; hashtags: string[] };
  facebook?: { caption: string; hashtags: string[] };
  tiktok?: { caption: string; hashtags: string[] };
  linkedin?: { caption: string; hashtags: string[] };
  whatsapp?: { message: string };
  x?: { caption: string; hashtags?: string[] };
  bluesky?: { caption: string };
  threads?: { caption: string; hashtags?: string[] };
}

/**
 * Internal API to process uploads and generate AI content
 * Direct implementation - no external n8n dependency
 */
export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { post_id, user_id, brand_profile_id, media_key, media_type, user_context, phone_number } = body;

    console.log(`[Process] Starting processing for post ${post_id}`);

    // 1. Fetch post, user, and brand profile in parallel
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
    const isVideo = media_type === "video";

    console.log(`[Process] Got signed URL for ${media_type}`);

    // 3. Build brand context for the prompt
    let brandContext = "";
    if (brandProfile) {
      brandContext = `## BRAND CONTEXT\n`;
      brandContext += `- Business: ${brandProfile.businessName}\n`;
      if (brandProfile.location) brandContext += `- Location: ${brandProfile.location}\n`;
      if (brandProfile.industry) brandContext += `- Industry: ${brandProfile.industry}\n`;
      if (brandProfile.primaryTone) brandContext += `- Tone: ${brandProfile.primaryTone}\n`;
      if (brandProfile.description) brandContext += `- About: ${brandProfile.description.substring(0, 500)}\n`;
      if (brandProfile.emojiStyle) brandContext += `- Emoji style: ${brandProfile.emojiStyle}\n`;
      if (brandProfile.website) brandContext += `- Website: ${brandProfile.website}\n`;
    } else {
      brandContext = "## BRAND CONTEXT\nNo brand profile - create broadly appealing content.";
    }

    const userContextText = user_context ? `\n## USER INSTRUCTIONS\n${user_context}` : "";

    // 4. Get the system prompt
    const systemPrompt = await getPrompt("prompt_content_generator");

    // 5. Build the user prompt
    const tiktokGuideline = isVideo
      ? `**TikTok (VIDEO):** Hook in first 3 words, casual, trend-aware, 3-5 hashtags`
      : `**TikTok:** SKIP - This is IMAGE content. TikTok is video-only.`;

    const promptText = `Create social media posts for this ${media_type} for ALL platforms listed below.

${brandContext}${userContextText}

## IMPORTANT RULES
1. Use the BRAND LOCATION above for any location references - do NOT guess location from the image
2. Match the brand's tone and emoji style
3. Generate content for ALL platforms listed (except TikTok if this is an image)

## PLATFORMS TO GENERATE

**Instagram** - Hook under 125 chars, 3-5 hashtags at end
**Facebook** - 40-80 chars optimal, 0-1 hashtags
${tiktokGuideline}
**LinkedIn** - Professional insight, 3-5 industry hashtags
**WhatsApp** - Marketing message with [LINK] placeholder, no hashtags
**X (Twitter)** - Under 280 chars, 1-2 hashtags inline
**Bluesky** - Under 300 chars, authentic tone
**Threads** - Under 500 chars, conversational

## OUTPUT FORMAT

Respond with JSON only. ${isVideo ? "Include tiktok field." : "Do NOT include tiktok field (video-only platform)."}:
{
  "imageAnalysis": "What makes this image/video compelling (1-2 sentences)",
  "instagram": {"caption": "full caption", "hashtags": ["without hash symbol"]},
  "facebook": {"caption": "caption", "hashtags": []},
  ${isVideo ? '"tiktok": {"caption": "caption", "hashtags": ["trending"]},' : ""}
  "linkedin": {"caption": "professional post", "hashtags": ["industry"]},
  "whatsapp": {"message": "marketing message with [LINK] placeholder"},
  "x": {"caption": "punchy under 280 chars", "hashtags": ["optional"]},
  "bluesky": {"caption": "authentic under 300 chars"},
  "threads": {"caption": "conversational under 500 chars", "hashtags": ["optional"]}
}`;

    console.log(`[Process] Calling Claude API...`);

    // 6. Call Claude API with the image/video URL
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5-20250514",
      max_tokens: 2500,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "url",
                url: signedUrl,
              },
            },
            {
              type: "text",
              text: promptText,
            },
          ],
        },
      ],
    });

    console.log(`[Process] Claude API response received`);

    // 7. Parse the response
    const responseText = response.content[0].type === "text" ? response.content[0].text : "";
    let posts: GeneratedPosts;

    try {
      let jsonStr = responseText;
      if (responseText.includes("```json")) {
        jsonStr = responseText.split("```json")[1].split("```")[0];
      } else if (responseText.includes("```")) {
        jsonStr = responseText.split("```")[1].split("```")[0];
      }
      posts = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      console.error(`[Process] Failed to parse Claude response:`, parseError);
      posts = {
        imageAnalysis: "Parse error - please try again",
        instagram: { caption: "", hashtags: [] },
        facebook: { caption: "", hashtags: [] },
        linkedin: { caption: "", hashtags: [] },
        whatsapp: { message: "" },
        x: { caption: "", hashtags: [] },
        bluesky: { caption: "" },
        threads: { caption: "", hashtags: [] },
      };
    }

    console.log(`[Process] Updating post in database...`);

    // 8. Update the post in the database
    const updatedPost = await prisma.post.update({
      where: { id: post_id },
      data: {
        status: "ready",
        imageAnalysis: posts.imageAnalysis || "",
        instagramCaption: posts.instagram?.caption || "",
        instagramHashtags: posts.instagram?.hashtags || [],
        facebookCaption: posts.facebook?.caption || "",
        facebookHashtags: posts.facebook?.hashtags || [],
        tiktokCaption: isVideo ? (posts.tiktok?.caption || "") : "",
        tiktokHashtags: isVideo ? (posts.tiktok?.hashtags || []) : [],
        tiktokIncluded: isVideo,
        linkedinCaption: posts.linkedin?.caption || "",
        linkedinHashtags: posts.linkedin?.hashtags || [],
        whatsappMessage: posts.whatsapp?.message || "",
        xCaption: posts.x?.caption || "",
        blueskyCaption: posts.bluesky?.caption || "",
        threadsCaption: posts.threads?.caption || "",
      },
    });

    console.log(`[Process] Post ${post_id} updated successfully`);

    // 9. If this came from WhatsApp, send preview back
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
              caption: updatedPost.instagramCaption || "",
              hashtags: updatedPost.instagramHashtags as string[] || [],
            },
            facebook: {
              caption: updatedPost.facebookCaption || "",
              hashtags: updatedPost.facebookHashtags as string[] || [],
            },
            tiktok: isVideo
              ? {
                  caption: updatedPost.tiktokCaption || "",
                  hashtags: updatedPost.tiktokHashtags as string[] || [],
                }
              : undefined,
            linkedin: updatedPost.linkedinCaption
              ? {
                  caption: updatedPost.linkedinCaption,
                  hashtags: updatedPost.linkedinHashtags as string[] || [],
                }
              : undefined,
            whatsapp: updatedPost.whatsappMessage
              ? { message: updatedPost.whatsappMessage }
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
      mediaType: media_type,
      platforms: [
        "instagram",
        "facebook",
        ...(isVideo ? ["tiktok"] : []),
        "linkedin",
        "whatsapp",
        "x",
        "bluesky",
        "threads",
      ],
    });
  } catch (error) {
    console.error("[Process] Error processing upload:", error);

    // Try to update post status to failed
    try {
      const body = await request.clone().json().catch(() => ({}));
      if (body.post_id) {
        await prisma.post.update({
          where: { id: body.post_id },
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
