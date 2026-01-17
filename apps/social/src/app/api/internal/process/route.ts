import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/db";
import { getSignedMediaUrl } from "@/lib/storage";
import { sendWhatsAppWithMedia, sendWhatsAppMessage, formatPostsForWhatsApp } from "@/lib/twilio";

// Extend timeout for this route - two Claude API calls need more time
export const maxDuration = 300; // 5 minutes (Vercel Pro maximum)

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

  // Track post_id for error handling
  let currentPostId: string | null = null;

  try {
    const body = await request.json();
    const { post_id, user_id, brand_profile_id, media_key, media_type, user_context, phone_number, tone, platforms } = body;
    currentPostId = post_id;

    // Get selected platforms (default all true for backwards compatibility)
    const selectedPlatforms = platforms || {
      instagram: true,
      facebook: true,
      tiktok: true,
      linkedin: true,
      whatsapp: true,
      x: true,
      bluesky: true,
      threads: true,
    };

    // Build list of platform names for prompt
    const platformList: string[] = [];
    if (selectedPlatforms.instagram) platformList.push("Instagram");
    if (selectedPlatforms.facebook) platformList.push("Facebook");
    if (selectedPlatforms.tiktok) platformList.push("TikTok");
    if (selectedPlatforms.linkedin) platformList.push("LinkedIn");
    if (selectedPlatforms.whatsapp) platformList.push("WhatsApp");
    if (selectedPlatforms.x) platformList.push("X/Twitter");
    if (selectedPlatforms.bluesky) platformList.push("Bluesky");
    if (selectedPlatforms.threads) platformList.push("Threads");

    console.log(`[Process] Starting processing for post ${post_id}, platforms: ${platformList.join(", ")}, tone: ${tone || "default"}`);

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

    // Use tone from request, or brand profile, or default
    const selectedTone = tone || brandProfile?.primaryTone || "broadly_appealing";

    // Build output format based on selected platforms
    const outputFormatParts: string[] = [
      '"imageAnalysis": "1 sentence: what\'s compelling about this image/video"',
      `"mediaType": "${media_type}"`,
    ];
    if (selectedPlatforms.instagram) outputFormatParts.push('"instagram": {"caption": "...", "hashtags": ["without hash symbol"]}');
    if (selectedPlatforms.facebook) outputFormatParts.push('"facebook": {"caption": "...", "hashtags": []}');
    if (selectedPlatforms.tiktok) outputFormatParts.push('"tiktok": {"caption": "...", "hashtags": []}');
    if (selectedPlatforms.linkedin) outputFormatParts.push('"linkedin": {"caption": "...", "hashtags": []}');
    if (selectedPlatforms.whatsapp) outputFormatParts.push('"whatsapp": {"message": "... [LINK]"}');
    if (selectedPlatforms.x) outputFormatParts.push('"x": {"caption": "...", "hashtags": []}');
    if (selectedPlatforms.bluesky) outputFormatParts.push('"bluesky": {"caption": "..."}');
    if (selectedPlatforms.threads) outputFormatParts.push('"threads": {"caption": "...", "hashtags": []}');

    // 5. Build the user prompt for generation
    const promptText = `Create social media posts for this ${media_type} for ONLY these platforms: ${platformList.join(", ")}.

## BRAND CONTEXT (USE THIS - DO NOT INFER FROM IMAGE)
- Business: ${brandProfile?.businessName || "Not specified"}
- LOCATION: ${brandProfile?.location || "Not specified"} ← ALWAYS use this, NEVER guess from image
- Industry: ${brandProfile?.industry || "Not specified"}
- Tone: ${selectedTone}
- About: ${brandProfile?.description?.substring(0, 500) || "Not specified"}
- Emoji style: ${brandProfile?.emojiStyle || "moderate"}
- Website: ${brandProfile?.website || "Not specified"}
${userContextText}

## RULES
1. Location = brand location above, NOT guessed from image
2. ONLY generate for the platforms listed above, no others
3. Match brand tone and emoji style

## OUTPUT FORMAT

Respond with JSON only:
{
  ${outputFormatParts.join(",\n  ")}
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
- Tone: ${selectedTone}
- Emoji style: ${brandProfile?.emojiStyle || "moderate"}
${userContextText}

## PLATFORMS TO CHECK
Only verify posts for these platforms: ${platformList.join(", ")}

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
        // Instagram
        instagramCaption: verifiedPosts.instagram?.caption || "",
        instagramHashtags: verifiedPosts.instagram?.hashtags || [],
        instagramIncluded: selectedPlatforms.instagram,
        // Facebook
        facebookCaption: verifiedPosts.facebook?.caption || "",
        facebookHashtags: verifiedPosts.facebook?.hashtags || [],
        facebookIncluded: selectedPlatforms.facebook,
        // TikTok
        tiktokCaption: verifiedPosts.tiktok?.caption || "",
        tiktokHashtags: verifiedPosts.tiktok?.hashtags || [],
        tiktokIncluded: selectedPlatforms.tiktok,
        // LinkedIn
        linkedinCaption: verifiedPosts.linkedin?.caption || "",
        linkedinHashtags: verifiedPosts.linkedin?.hashtags || [],
        linkedinIncluded: selectedPlatforms.linkedin,
        // WhatsApp
        whatsappMessage: verifiedPosts.whatsapp?.message || "",
        whatsappIncluded: selectedPlatforms.whatsapp,
        // X/Twitter
        xCaption: verifiedPosts.x?.caption || "",
        xIncluded: selectedPlatforms.x,
        // Bluesky
        blueskyCaption: verifiedPosts.bluesky?.caption || "",
        blueskyIncluded: selectedPlatforms.bluesky,
        // Threads
        threadsCaption: verifiedPosts.threads?.caption || "",
        threadsIncluded: selectedPlatforms.threads,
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
            tiktok: updatedPost.tiktokCaption
              ? {
                  caption: updatedPost.tiktokCaption,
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

    // Build list of included platforms for response
    const includedPlatforms: string[] = [];
    if (selectedPlatforms.instagram) includedPlatforms.push("instagram");
    if (selectedPlatforms.facebook) includedPlatforms.push("facebook");
    if (selectedPlatforms.tiktok) includedPlatforms.push("tiktok");
    if (selectedPlatforms.linkedin) includedPlatforms.push("linkedin");
    if (selectedPlatforms.whatsapp) includedPlatforms.push("whatsapp");
    if (selectedPlatforms.x) includedPlatforms.push("x");
    if (selectedPlatforms.bluesky) includedPlatforms.push("bluesky");
    if (selectedPlatforms.threads) includedPlatforms.push("threads");

    return NextResponse.json({
      success: true,
      postId: post_id,
      mediaType: media_type,
      platforms: includedPlatforms,
    });
  } catch (error) {
    console.error("[Process] Error processing upload:", error);

    // Update post status to failed using tracked post_id
    if (currentPostId) {
      try {
        await prisma.post.update({
          where: { id: currentPostId },
          data: { status: "failed" },
        });
        console.log(`[Process] Marked post ${currentPostId} as failed`);
      } catch (updateError) {
        console.error(`[Process] Failed to update post status:`, updateError);
      }
    }

    return NextResponse.json(
      { error: "Processing failed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
