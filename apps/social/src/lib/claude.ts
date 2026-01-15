import Anthropic from "@anthropic-ai/sdk";
import { getPrompt } from "./prompts";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface BrandContext {
  businessName?: string;
  description?: string;
  location?: string;
  industry?: string;
  primaryTone?: string;
  toneModifiers?: string[];
  languages?: string[];
  languageStyle?: string;
  noGoTopics?: string[];
  learnedPhrases?: string[];
  learnedHashtags?: string[];
  emojiStyle?: string;
  topThemes?: Record<string, unknown>;
}

export interface GeneratedPosts {
  imageAnalysis: string;
  mediaType?: "image" | "video";
  instagram: {
    caption: string;
    hashtags: string[];
    bestTime?: string;
  };
  facebook: {
    caption: string;
    hashtags: string[];
    bestTime?: string;
  };
  tiktok?: {
    // Optional - only for video content
    caption: string;
    hashtags: string[];
    bestTime?: string;
  };
  linkedin?: {
    caption: string;
    hashtags: string[];
    bestTime?: string;
  };
  whatsapp?: {
    message: string;
  };
  x?: {
    caption: string;
    hashtags?: string[];
  };
  bluesky?: {
    caption: string;
  };
  threads?: {
    caption: string;
    hashtags?: string[];
  };
}

export interface ReviewedPosts {
  instagram: {
    status: "approved" | "edited";
    caption: string;
    hashtags: string[];
    editNotes?: string;
  };
  facebook: {
    status: "approved" | "edited";
    caption: string;
    hashtags: string[];
    editNotes?: string;
  };
  tiktok?: {
    status: "approved" | "edited";
    caption: string;
    hashtags: string[];
    editNotes?: string;
  };
  linkedin?: {
    status: "approved" | "edited";
    caption: string;
    hashtags: string[];
    editNotes?: string;
  };
  whatsapp?: {
    status: "approved" | "edited";
    message: string;
    editNotes?: string;
  };
  x?: {
    status: "approved" | "edited";
    caption: string;
    hashtags?: string[];
    editNotes?: string;
  };
  bluesky?: {
    status: "approved" | "edited";
    caption: string;
    editNotes?: string;
  };
  threads?: {
    status: "approved" | "edited";
    caption: string;
    hashtags?: string[];
    editNotes?: string;
  };
}

export async function generatePosts(
  imageBase64: string,
  brandContext: BrandContext | null,
  customPrompt?: string,
  mediaType: "image" | "video" = "image"
): Promise<GeneratedPosts> {
  const systemPrompt = customPrompt || (await getPrompt("prompt_content_generator"));

  const mediaTypeNote = mediaType === "video"
    ? "This is VIDEO content - include TikTok in your response."
    : "This is IMAGE content - do NOT include TikTok (TikTok is video-only).";

  const userContent: Anthropic.MessageCreateParams["messages"][0]["content"] = [
    {
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: imageBase64,
      },
    },
    {
      type: "text",
      text: brandContext
        ? `BRAND CONTEXT:\n${JSON.stringify(brandContext, null, 2)}\n\nMEDIA TYPE: ${mediaType.toUpperCase()}\n${mediaTypeNote}\n\nGenerate posts for all applicable platforms.`
        : `No brand context provided. Generate broadly appealing posts.\n\nMEDIA TYPE: ${mediaType.toUpperCase()}\n${mediaTypeNote}`,
    },
  ];

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";

  // Extract JSON from response (handle markdown code blocks)
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
  const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;

  return JSON.parse(jsonStr);
}

export async function reviewPosts(
  imageBase64: string,
  draftPosts: GeneratedPosts,
  brandContext: BrandContext | null,
  customPrompt?: string
): Promise<ReviewedPosts> {
  const systemPrompt = customPrompt || (await getPrompt("prompt_quality_reviewer"));

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    system: systemPrompt,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: "image/jpeg", data: imageBase64 },
          },
          {
            type: "text",
            text: `BRAND BRIEF:\n${brandContext ? JSON.stringify(brandContext) : "None - make broadly appealing"}\n\nDRAFT POSTS:\n${JSON.stringify(draftPosts)}\n\nReview and improve if needed.`,
          },
        ],
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";

  // Extract JSON from response
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
  const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;

  return JSON.parse(jsonStr);
}

export async function analyzeVideoFrames(
  frames: string[], // Array of base64 images
  transcript: string | null,
  brandContext: BrandContext | null
): Promise<GeneratedPosts> {
  const systemPrompt = await getPrompt("prompt_content_generator");

  // Create content with multiple frames
  const imageBlocks: Anthropic.ImageBlockParam[] = frames.slice(0, 5).map((frame) => ({
    type: "image",
    source: {
      type: "base64",
      media_type: "image/jpeg",
      data: frame,
    },
  }));

  const userContent: Anthropic.MessageCreateParams["messages"][0]["content"] = [
    ...imageBlocks,
    {
      type: "text",
      text: `This is a VIDEO with ${frames.length} key frames shown above.
${transcript ? `\nTRANSCRIPT: ${transcript}` : ""}
${brandContext ? `\nBRAND CONTEXT:\n${JSON.stringify(brandContext, null, 2)}` : "\nNo brand context - make broadly appealing."}

Generate posts for all platforms, keeping in mind this is video content.`,
    },
  ];

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
  const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;

  return JSON.parse(jsonStr);
}
