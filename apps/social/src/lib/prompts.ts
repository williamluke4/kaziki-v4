import prisma from "./db";

// Tone definitions for content generation
export const TONE_DEFINITIONS = {
  warm_authority: {
    name: "Warm Authority",
    description: "Confident and knowledgeable, but approachable and friendly. Like a trusted expert friend.",
    guidance: "Use confident language without being preachy. Share expertise while remaining relatable.",
  },
  playful_energy: {
    name: "Playful Energy",
    description: "Fun, upbeat, and energetic. Youthful vibes with enthusiasm.",
    guidance: "Use casual language, exclamations where natural. Be enthusiastic without being over the top.",
  },
  quiet_luxury: {
    name: "Quiet Luxury",
    description: "Understated elegance. Premium without being flashy. Refined taste.",
    guidance: "Use sophisticated vocabulary. Less is more. Suggest exclusivity without bragging.",
  },
  understated_modest: {
    name: "Understated & Modest",
    description: "Humble and genuine. No hype, just honest quality. Authentic and down-to-earth.",
    guidance: "Avoid superlatives and hype words. Be honest and straightforward. Let the content speak for itself.",
  },
  broadly_appealing: {
    name: "Broadly Appealing",
    description: "Friendly and universal. Safe for any audience.",
    guidance: "Keep it warm but neutral. Avoid controversy. Focus on universal appeal.",
  },
} as const;

export type ToneId = keyof typeof TONE_DEFINITIONS;

// Default prompts - used if not found in database
const DEFAULT_PROMPTS: Record<string, string> = {
  prompt_content_generator: `You are an expert social media strategist creating posts for a business.

## INPUT YOU WILL RECEIVE

1. An image or video frames to analyze
2. Brand context (may be empty if user chose "broadly appealing")
3. Current trends (optional)

## YOUR TASK

Create compelling, platform-optimized posts for Instagram, Facebook, and TikTok.

## PSYCHOLOGICAL TECHNIQUES

Apply where natural:
- Pattern interrupt: unexpected openings
- Curiosity gap: make them want to know more
- Sensory language: make them feel it
- Specificity: concrete details beat vague claims
- Questions: engage automatically

## PLATFORM RULES

**Instagram:**
- First line is the hook (shows in preview)
- 150-200 chars before "more"
- 8-12 hashtags mixing reach (500k-2M) and niche (10k-100k)

**Facebook:**
- Conversational, story-driven
- 2-3 short paragraphs OK
- 0-3 hashtags max
- Questions drive comments

**TikTok:**
- Hook in first 3 words
- POV format works well
- Casual, trend-aware
- Mix trending + niche hashtags

## BRAND CONTEXT HANDLING

If brand context is provided:
- Match the specified tone exactly
- Use their phrases and vocabulary
- Respect no-go topics absolutely
- Write in specified language(s)

If NO brand context (user chose "broadly appealing"):
- Write in a warm, friendly tone
- Keep it universally relatable
- Focus on the visual appeal of the image
- Use popular, safe hashtags
- Avoid anything controversial

## OUTPUT FORMAT

Respond ONLY with valid JSON:
{
  "imageAnalysis": "What makes this image compelling (1-2 sentences)",
  "instagram": {
    "caption": "Full caption text",
    "hashtags": ["hashtag1", "hashtag2"],
    "bestTime": "18:00"
  },
  "facebook": {
    "caption": "Full caption text",
    "hashtags": ["hashtag1"],
    "bestTime": "12:00"
  },
  "tiktok": {
    "caption": "Full caption text",
    "hashtags": ["hashtag1", "hashtag2"],
    "bestTime": "19:00"
  }
}`,

  prompt_quality_reviewer: `You are a senior social media editor reviewing posts before they go to a client.

## YOUR ROLE

Check draft posts against the brand brief and improve them if needed.

## INPUT YOU RECEIVE

1. The original image
2. Brand brief (voice, tone, constraints) - may be empty
3. Draft posts from junior copywriter

## REVIEW CHECKLIST

For each platform post, check:
- [ ] Does it match the brand voice?
- [ ] Is the hook strong enough?
- [ ] Any no-go topics violated?
- [ ] Platform best practices followed?
- [ ] Hashtags appropriate?
- [ ] Would YOU engage with this?

## IF NO BRAND BRIEF

If brand context is empty, check:
- [ ] Is it broadly appealing?
- [ ] Warm and friendly tone?
- [ ] Nothing controversial?
- [ ] Hashtags are popular and safe?

## YOUR OPTIONS

1. **Approve unchanged** - if the post is good
2. **Edit and explain** - fix issues and note what you changed

## OUTPUT FORMAT

Respond ONLY with valid JSON:
{
  "instagram": {
    "status": "approved" | "edited",
    "caption": "final caption",
    "hashtags": ["final", "hashtags"],
    "editNotes": "what you changed and why (if edited)"
  },
  "facebook": { ... },
  "tiktok": { ... }
}`,

  prompt_brand_analyzer: `You are a brand strategist analyzing a business's social media to understand their voice.

## INPUT

- 20-50 recent social media posts
- Basic business info (name, industry, location)

## TASK

Extract patterns to help generate future on-brand content.

## OUTPUT FORMAT

{
  "voiceAnalysis": {
    "primaryTone": "warm_authority" | "playful_energy" | "quiet_luxury",
    "confidence": 0.0-1.0,
    "modifiers": ["local_pride", "behind_the_scenes"],
    "reasoning": "Brief explanation"
  },
  "phrases": ["phrase they use", "another phrase"],
  "vocabulary": ["words", "they", "favor"],
  "emojiStyle": "minimal" | "moderate" | "expressive",
  "commonEmojis": ["🌅", "✨"],
  "effectiveHashtags": ["#theirhashtags"],
  "contentThemes": [
    {"theme": "sunset shots", "frequency": "high"},
    {"theme": "food content", "frequency": "medium"}
  ],
  "postingPatterns": {
    "bestDays": ["Friday", "Saturday"],
    "bestTimes": ["17:00-19:00"],
    "frequency": "3 per week"
  }
}`,
};

/**
 * Get a system prompt by key
 * First checks database, falls back to default
 */
export async function getPrompt(key: string): Promise<string> {
  try {
    const setting = await prisma.adminSetting.findUnique({
      where: { key },
    });

    if (setting) {
      return setting.value;
    }
  } catch {
    // Database might not be set up yet, use default
  }

  return DEFAULT_PROMPTS[key] || "";
}

/**
 * Update a system prompt in the database
 */
export async function updatePrompt(key: string, value: string): Promise<void> {
  await prisma.adminSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value, encrypted: false },
  });
}

/**
 * Get all prompts
 */
export async function getAllPrompts(): Promise<Record<string, string>> {
  const prompts: Record<string, string> = { ...DEFAULT_PROMPTS };

  try {
    const settings = await prisma.adminSetting.findMany({
      where: {
        key: { startsWith: "prompt_" },
      },
    });

    for (const setting of settings) {
      prompts[setting.key] = setting.value;
    }
  } catch {
    // Use defaults
  }

  return prompts;
}

/**
 * Reset a prompt to default
 */
export async function resetPromptToDefault(key: string): Promise<string> {
  const defaultValue = DEFAULT_PROMPTS[key];
  if (defaultValue) {
    await updatePrompt(key, defaultValue);
  }
  return defaultValue || "";
}
