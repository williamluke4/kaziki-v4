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
  instagram: {
    caption: string;
    hashtags: string[];
    bestTime: string;
  };
  facebook: {
    caption: string;
    hashtags: string[];
    bestTime: string;
  };
  tiktok: {
    caption: string;
    hashtags: string[];
    bestTime: string;
  };
  linkedin?: {
    caption: string;
    hashtags: string[];
    bestTime: string;
  };
  whatsapp?: {
    message: string;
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
  tiktok: {
    status: "approved" | "edited";
    caption: string;
    hashtags: string[];
    editNotes?: string;
  };
}

export async function generatePosts(
  imageBase64: string,
  brandContext: BrandContext | null,
  customPrompt?: string
): Promise<GeneratedPosts> {
  const systemPrompt = customPrompt || (await getPrompt("prompt_content_generator"));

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
        ? `BRAND CONTEXT:\n${JSON.stringify(brandContext, null, 2)}\n\nGenerate posts for all platforms.`
        : `No brand context provided. Generate broadly appealing posts.`,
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
