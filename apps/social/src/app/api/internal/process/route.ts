import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

// Extend timeout for this route - two Claude API calls need more time
export const maxDuration = 120; // 2 minutes (Vercel Pro allows up to 300)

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

interface VerifiedPosts {
  imageAnalysis?: string;
  mediaType?: string;
  instagram?: { caption: string; hashtags: string[] };
  facebook?: { caption: string; hashtags: string[] };
  tiktok?: { caption: string; hashtags: string[] };
  linkedin?: { caption: string; hashtags: string[] };
  whatsapp?: { message: string };
  x?: { caption: string; hashtags?: string[] };
  bluesky?: { caption: string };
  threads?: { caption: string; hashtags?: string[] };
  changes?: string[];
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

    // 3. Build user context if provided
    const userContextText = user_context ? `\n## USER INSTRUCTIONS\n${user_context}` : "";

    // 4. Build the GENERATION system prompt (Step 1)
    const generationSystemPrompt = `You generate social media captions. Follow these rules EXACTLY.

---

## LENGTH TARGETS

| Platform | Target chars | Hashtags |
|----------|--------------|----------|
| Instagram | Under 150 (hook under 125) | 3-5 at end |
| Facebook | Under 80 | 0-1 |
| TikTok | Under 100 | 3-5 at end |
| LinkedIn | Under 300 | 3-5 at end |
| WhatsApp | Under 200 | 0 |
| X/Twitter | Under 180 | 1-2 inline |
| Bluesky | Under 200 | 0 |
| Threads | Under 250 | 0-2 |

Write SHORT. Aim for 50-70% of the target.

---

## MANDATORY PSYCHOLOGY RULES

1. **HIGH-AROUSAL ONLY**: Use awe, excitement, surprise, inspiration, amusement. NEVER use sadness, melancholy, passive contentment.

2. **CURIOSITY GAP**: Hook must hint at value WITHOUT revealing it. Create incompleteness the reader wants to resolve.

3. **SOCIAL CURRENCY**: Reader must look good/smart/connected by sharing this.

4. **ONE CTA ONLY**: Exactly one action per caption. Question OR save-prompt OR share-prompt. Never multiple.

5. **"YOU" LANGUAGE**: Address reader directly.

---

## HOOK FORMULAS (use one)

- Contrarian: "Why [common belief] is wrong..."
- Loss frame: "The mistake that's killing your [goal]..."
- Open loop: "The one thing that changed everything..."
- Identity: "If you're a [type], this is for you"
- Transformation: "I [did X] and [unexpected result]"
- Stat-based: "[X]% of people don't know this..."

---

## PLATFORM-SPECIFIC RULES

**Instagram** - First 125 chars visible before truncation. Emojis: 3-5.
**TikTok** - Minimal caption, video carries message. Mix trending + niche hashtags.
**LinkedIn** - Professional insight, counterintuitive take, invite dialogue.
**X/Twitter** - Distill to essence. Hashtags inline, not appended.
**Facebook** - Community/belonging focus. Concise question or statement.
**WhatsApp** - Direct marketing message with [LINK] placeholder.
**Bluesky** - Authentic, conversational. No hashtags.
**Threads** - Conversational, casual.`;

    // 5. Build the user prompt for generation
    const tiktokLine = isVideo
      ? `"tiktok": {"caption": "...", "hashtags": []},`
      : "";

    const promptText = `Create social media posts for this ${media_type} for ALL platforms listed below.

## BRAND CONTEXT (USE THIS - DO NOT INFER FROM IMAGE)
- Business: ${brandProfile?.businessName || "Not specified"}
- LOCATION: ${brandProfile?.location || "Not specified"} ← ALWAYS use this, NEVER guess from image
- Industry: ${brandProfile?.industry || "Not specified"}
- Tone: ${brandProfile?.primaryTone || "friendly"}
- About: ${brandProfile?.description?.substring(0, 500) || "Not specified"}
- Emoji style: ${brandProfile?.emojiStyle || "moderate"}
- Website: ${brandProfile?.website || "Not specified"}
${userContextText}

## RULES
1. Location = brand location above, NOT guessed from image
2. ${isVideo ? "Include TikTok" : "Skip TikTok (image content, TikTok is video-only)"}
3. Match brand tone and emoji style

## OUTPUT FORMAT

Respond with JSON only:
{
  "imageAnalysis": "1 sentence: what's compelling about this image/video",
  "mediaType": "${media_type}",
  "instagram": {"caption": "...", "hashtags": ["without hash symbol"]},
  "facebook": {"caption": "...", "hashtags": []},
  ${tiktokLine}
  "linkedin": {"caption": "...", "hashtags": []},
  "whatsapp": {"message": "... [LINK]"},
  "x": {"caption": "...", "hashtags": []},
  "bluesky": {"caption": "..."},
  "threads": {"caption": "...", "hashtags": []}
}`;

    console.log(`[Process] Step 1: Calling Claude API to generate posts...`);

    // 6. Call Claude API with the image/video URL (STEP 1: GENERATION)
    const generationResponse = await anthropic.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 2500,
      system: generationSystemPrompt,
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

    console.log(`[Process] Step 1 complete: Generation response received`);

    // 7. Parse the generation response
    const generationText = generationResponse.content[0].type === "text" ? generationResponse.content[0].text : "";
    let generatedPosts: GeneratedPosts;

    try {
      let jsonStr = generationText;
      if (generationText.includes("```json")) {
        jsonStr = generationText.split("```json")[1].split("```")[0];
      } else if (generationText.includes("```")) {
        jsonStr = generationText.split("```")[1].split("```")[0];
      }
      generatedPosts = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      console.error(`[Process] Failed to parse generation response:`, parseError);
      generatedPosts = {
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

    // 8. STEP 2: VERIFICATION - Second Claude call to review and improve posts
    console.log(`[Process] Step 2: Calling Claude API to verify posts...`);

    const verificationSystemPrompt = `You are a quality checker for social media captions. You receive generated captions and must verify they meet requirements. Fix any that don't.

---

## CHARACTER LIMITS (HARD)

| Platform | MAX chars (excluding hashtags) |
|----------|-------------------------------|
| Instagram | 150 |
| Facebook | 80 |
| TikTok | 100 |
| LinkedIn | 300 |
| WhatsApp | 200 |
| X/Twitter | 180 |
| Bluesky | 200 |
| Threads | 250 |

Count characters for each caption. If over limit, rewrite shorter while preserving the hook and CTA.

---

## PSYCHOLOGY CHECKS

For each caption, verify:

1. **HIGH-AROUSAL**: Does it use awe, excitement, surprise, inspiration, or amusement?
   - FAIL if: sad, melancholy, passive, "grateful," "peaceful," "quiet moment"
   - FIX: Rewrite with energy and activation

2. **CURIOSITY GAP**: Does the hook hint without revealing?
   - FAIL if: Gives away the full message upfront, no reason to keep reading
   - FIX: Add incompleteness, tease the value

3. **SOCIAL CURRENCY**: Would sharing this make someone look good?
   - FAIL if: Generic, boring, no status value
   - FIX: Add insider knowledge, identity signal, or impressive framing

4. **SINGLE CTA**: Is there exactly one call to action?
   - FAIL if: Multiple asks ("like, comment, share, visit")
   - FIX: Keep strongest CTA, delete others

5. **"YOU" LANGUAGE**: Does it address the reader directly?
   - FAIL if: Third person, passive voice, no direct address
   - FIX: Rewrite with "you" / "your"

---

## HASHTAG CHECKS

| Platform | Required count | Placement |
|----------|----------------|-----------|
| Instagram | 3-5 | End |
| Facebook | 0-1 | End |
| TikTok | 3-5 | End |
| LinkedIn | 3-5 | End |
| WhatsApp | 0 | N/A |
| X/Twitter | 1-2 | Inline |
| Bluesky | 0 | N/A |
| Threads | 0-2 | End |

If wrong count, add or remove hashtags. Ensure they're relevant to industry/content, not generic (#love #instagood = bad).

---

## BRAND COMPLIANCE

Check against provided brand context:
- Location matches brand location (not guessed from image)
- Tone matches brand tone
- Emoji usage matches brand emoji style

---

## OUTPUT FORMAT

Return corrected JSON in same format as input. Add a "changes" field listing what you fixed:

{
  "imageAnalysis": "...",
  "mediaType": "...",
  "instagram": {"caption": "...", "hashtags": [...]},
  "facebook": {"caption": "...", "hashtags": [...]},
  "tiktok": {"caption": "...", "hashtags": [...]},
  "linkedin": {"caption": "...", "hashtags": [...]},
  "whatsapp": {"message": "..."},
  "x": {"caption": "...", "hashtags": [...]},
  "bluesky": {"caption": "..."},
  "threads": {"caption": "...", "hashtags": [...]},
  "changes": [
    "instagram: shortened from 180 to 145 chars",
    "facebook: rewrote hook to add curiosity gap",
    "x: removed extra CTA"
  ]
}

If no changes needed for a platform, keep original. Only rewrite what fails checks.`;

    const verificationPromptText = `Verify and fix these generated social media posts.

## BRAND CONTEXT
- Business: ${brandProfile?.businessName || "Not specified"}
- Location: ${brandProfile?.location || "Not specified"}
- Industry: ${brandProfile?.industry || "Not specified"}
- Tone: ${brandProfile?.primaryTone || "friendly"}
- Emoji style: ${brandProfile?.emojiStyle || "moderate"}
${userContextText}

## GENERATED POSTS TO VERIFY

${JSON.stringify(generatedPosts, null, 2)}

Check each post against all requirements. Fix any that fail. Return corrected JSON with "changes" array.`;

    const verificationResponse = await anthropic.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 2500,
      system: verificationSystemPrompt,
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
              text: verificationPromptText,
            },
          ],
        },
      ],
    });

    console.log(`[Process] Step 2 complete: Verification response received`);

    // 9. Parse the verification response
    const verificationText = verificationResponse.content[0].type === "text" ? verificationResponse.content[0].text : "";
    let verifiedPosts: VerifiedPosts;

    try {
      let jsonStr = verificationText;
      if (verificationText.includes("```json")) {
        jsonStr = verificationText.split("```json")[1].split("```")[0];
      } else if (verificationText.includes("```")) {
        jsonStr = verificationText.split("```")[1].split("```")[0];
      }
      verifiedPosts = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      console.error(`[Process] Failed to parse verification response, using original posts:`, parseError);
      // If verification parsing fails, use the original generated posts
      verifiedPosts = {
        imageAnalysis: generatedPosts.imageAnalysis,
        mediaType: media_type,
        instagram: generatedPosts.instagram,
        facebook: generatedPosts.facebook,
        tiktok: generatedPosts.tiktok,
        linkedin: generatedPosts.linkedin,
        whatsapp: generatedPosts.whatsapp,
        x: generatedPosts.x,
        bluesky: generatedPosts.bluesky,
        threads: generatedPosts.threads,
        changes: [],
      };
    }

    // 10. Log any changes made during verification
    if (verifiedPosts.changes && verifiedPosts.changes.length > 0) {
      console.log(`[Process] Verification made ${verifiedPosts.changes.length} changes:`, verifiedPosts.changes);
    } else {
      console.log(`[Process] Verification: All posts passed checks`);
    }

    console.log(`[Process] Updating post in database...`);

    // 11. Update the post in the database with verified posts
    const updatedPost = await prisma.post.update({
      where: { id: post_id },
      data: {
        status: "ready",
        imageAnalysis: verifiedPosts.imageAnalysis || generatedPosts.imageAnalysis || "",
        instagramCaption: verifiedPosts.instagram?.caption || "",
        instagramHashtags: verifiedPosts.instagram?.hashtags || [],
        facebookCaption: verifiedPosts.facebook?.caption || "",
        facebookHashtags: verifiedPosts.facebook?.hashtags || [],
        tiktokCaption: isVideo ? (verifiedPosts.tiktok?.caption || "") : "",
        tiktokHashtags: isVideo ? (verifiedPosts.tiktok?.hashtags || []) : [],
        tiktokIncluded: isVideo,
        linkedinCaption: verifiedPosts.linkedin?.caption || "",
        linkedinHashtags: verifiedPosts.linkedin?.hashtags || [],
        whatsappMessage: verifiedPosts.whatsapp?.message || "",
        xCaption: verifiedPosts.x?.caption || "",
        blueskyCaption: verifiedPosts.bluesky?.caption || "",
        threadsCaption: verifiedPosts.threads?.caption || "",
        // Store verification changes as review notes
        reviewNotes: verifiedPosts.changes?.length ? verifiedPosts.changes.join("\n") : null,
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
