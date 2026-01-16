import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

/**
 * Internal API to process uploads and generate AI content
 * Calls n8n workflow for two-stage AI generation (Sonnet) + verification (Opus)
 */
export async function POST(request: NextRequest) {
  // Verify internal API key
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.INTERNAL_API_KEY}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { post_id, user_id, brand_profile_id, media_key, media_type, tone, user_context, platforms, phone_number } = body;

    console.log(`[Process] Starting processing for post ${post_id}`);

    // 1. Fetch the post and user data
    const [post, user] = await Promise.all([
      prisma.post.findUnique({ where: { id: post_id } }),
      prisma.user.findUnique({ where: { id: user_id } }),
    ]);

    if (!post || !user) {
      console.error(`[Process] Post or user not found: post=${post_id}, user=${user_id}`);
      return NextResponse.json({ error: "Post or user not found" }, { status: 404 });
    }

    // 2. Call n8n webhook for AI processing (two-stage: generation + verification)
    const n8nPayload = {
      post_id,
      user_id,
      brand_profile_id,
      media_key,
      media_type: media_type || "image",
      user_context: user_context || null,
      tone: tone || "broadly_appealing",
    };

    console.log(`[Process] Calling n8n workflow...`);

    const n8nResponse = await fetch("https://n8n.kaziki.app/webhook/process-upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(n8nPayload),
    });

    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text();
      console.error(`[Process] n8n webhook failed: ${n8nResponse.status} - ${errorText}`);
      throw new Error(`n8n webhook failed: ${n8nResponse.status}`);
    }

    const n8nResult = await n8nResponse.json();
    console.log(`[Process] n8n workflow completed:`, n8nResult);

    // 3. If this came from WhatsApp, send preview back
    if (phone_number) {
      try {
        // Fetch the updated post to get the generated content
        const updatedPost = await prisma.post.findUnique({ where: { id: post_id } });

        if (updatedPost) {
          const signedUrl = await getSignedMediaUrl(media_key, 3600);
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
              tiktok: {
                caption: updatedPost.tiktokCaption || "",
                hashtags: updatedPost.tiktokHashtags as string[] || [],
              },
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
        }
      } catch (whatsappError) {
        console.error(`[Process] Failed to send WhatsApp preview:`, whatsappError);
        // Don't fail the whole process if WhatsApp fails
      }
    }

    return NextResponse.json({
      success: true,
      postId: post_id,
      n8nResult,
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
