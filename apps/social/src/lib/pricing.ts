/**
 * Pricing configuration for Kaziki Social
 * Updated with tiered video pricing based on duration
 */

export const PRICING = {
  // Per-post costs (internal actual costs)
  IMAGE_POST: 0.125,         // $0.25 displayed (includes AI, publishing, WhatsApp)
  VIDEO_SHORT: 0.15,         // 0-15s video, $0.30 displayed
  VIDEO_MEDIUM: 0.175,       // 15-30s video, $0.35 displayed
  VIDEO_LONG: 0.225,         // 30-60s video, $0.45 displayed

  // Display multiplier (displayed price = actual * MULTIPLIER)
  MULTIPLIER: 2,

  // Legacy constants (for backwards compatibility)
  AI_GENERATION_IMAGE: 0.05,
  AI_GENERATION_VIDEO: 0.10,
  AI_REVIEW: 0.03,
  PUBLISHING_PER_PLATFORM: 0.02,
  WHATSAPP_MESSAGE: 0.005,
  POST_PRICE: 0.25, // $0.25 per image post for all 5 platforms

  // Subscription tiers
  TIERS: {
    starter: {
      name: "Starter",
      monthlyPosts: 10,
      price: 0, // Free
      pricePerExtra: 0.30,
    },
    growth: {
      name: "Growth",
      monthlyPosts: 50,
      price: 15,
      pricePerExtra: 0.25,
    },
    scale: {
      name: "Scale",
      monthlyPosts: 200,
      price: 49,
      pricePerExtra: 0.20,
    },
  },
} as const;

export interface CostEstimate {
  generation: number;
  review: number;
  publishing: number;
  whatsapp: number;
  total: number;
  userPrice: number;
  margin: number;
}

/**
 * Calculate the cost estimate for a post
 */
export function calculateCostEstimate(
  mediaType: "image" | "video",
  platforms: string[],
  includeWhatsApp: boolean = false
): CostEstimate {
  const generation =
    mediaType === "video" ? PRICING.AI_GENERATION_VIDEO : PRICING.AI_GENERATION_IMAGE;
  const review = PRICING.AI_REVIEW;
  const publishing = platforms.length * PRICING.PUBLISHING_PER_PLATFORM;
  const whatsapp = includeWhatsApp ? PRICING.WHATSAPP_MESSAGE * 3 : 0; // Preview + confirmation

  const total = generation + review + publishing + whatsapp;
  const userPrice = PRICING.POST_PRICE;
  const margin = userPrice - total;

  return {
    generation,
    review,
    publishing,
    whatsapp,
    total,
    userPrice,
    margin,
  };
}

/**
 * Check if user has sufficient balance
 */
export function hasSufficientBalance(balance: number, cost: number): boolean {
  return balance >= cost;
}

/**
 * Calculate remaining posts for a user
 */
export function getRemainingPosts(balance: number): number {
  return Math.floor(balance / PRICING.POST_PRICE);
}

/**
 * Format price for display
 */
export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Calculate post cost based on media type and video duration
 */
export function calculatePostCost(
  mediaType: "image" | "video",
  videoDuration?: number
): { actual: number; displayed: number } {
  let actual: number;

  if (mediaType === "image") {
    actual = PRICING.IMAGE_POST;
  } else {
    // Video - scale by duration
    if (!videoDuration || videoDuration <= 15) {
      actual = PRICING.VIDEO_SHORT;
    } else if (videoDuration <= 30) {
      actual = PRICING.VIDEO_MEDIUM;
    } else {
      actual = PRICING.VIDEO_LONG;
    }
  }

  return {
    actual,
    displayed: actual * PRICING.MULTIPLIER,
  };
}

/**
 * Get tier info for a given monthly usage
 */
export function recommendTier(monthlyPosts: number): keyof typeof PRICING.TIERS {
  if (monthlyPosts <= 10) return "starter";
  if (monthlyPosts <= 50) return "growth";
  return "scale";
}

/**
 * Calculate monthly cost for a tier
 */
export function calculateMonthlyCost(
  tier: keyof typeof PRICING.TIERS,
  postsUsed: number
): number {
  const tierInfo = PRICING.TIERS[tier];
  const baseCost = tierInfo.price;
  const extraPosts = Math.max(0, postsUsed - tierInfo.monthlyPosts);
  const extraCost = extraPosts * tierInfo.pricePerExtra;
  return baseCost + extraCost;
}
