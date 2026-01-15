/**
 * Shared tone options for brand voice
 * Used in onboarding and upload modal
 */

export const TONE_OPTIONS = [
  {
    id: "warm_authority",
    name: "Warm Authority",
    description: "Confident but approachable. Expert but friendly.",
    shortDesc: "Confident, approachable expert",
  },
  {
    id: "confident_understated",
    name: "Confident but Understated",
    description: "Self-assured without being loud. Quiet confidence.",
    shortDesc: "Self-assured, quiet confidence",
  },
  {
    id: "playful_energy",
    name: "Playful Energy",
    description: "Fun, casual, doesn't take itself too seriously.",
    shortDesc: "Fun, energetic, youthful",
  },
  {
    id: "quiet_luxury",
    name: "Quiet Luxury",
    description: "Understated, refined, sophisticated.",
    shortDesc: "Understated elegance",
  },
  {
    id: "broadly_appealing",
    name: "Broadly Appealing",
    description: "We'll create universally relatable content without specific brand voice.",
    shortDesc: "Friendly and universal",
    isDefault: true,
  },
] as const;

export const TONE_MODIFIERS = [
  { id: "local_pride", name: "Local Pride", description: "Celebrate your location and community" },
  { id: "aspirational", name: "Aspirational", description: "Inspire and motivate your audience" },
  { id: "behind_the_scenes", name: "Behind the Scenes", description: "Show the human side of your business" },
  { id: "educational", name: "Educational", description: "Share tips and teach your audience" },
] as const;

export type ToneId = typeof TONE_OPTIONS[number]["id"];
export type ToneModifierId = typeof TONE_MODIFIERS[number]["id"];

export const DEFAULT_TONE: ToneId = "broadly_appealing";

/**
 * Get tone by ID
 */
export function getToneById(id: string) {
  return TONE_OPTIONS.find((t) => t.id === id);
}

/**
 * Get tone name by ID
 */
export function getToneName(id: string): string {
  return getToneById(id)?.name || "Broadly Appealing";
}
