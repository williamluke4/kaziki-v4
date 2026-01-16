import prisma from "@/lib/db";
import { sendWhatsAppMessage, sendWhatsAppWithButtons } from "@/lib/twilio";
import { ConversationState, UserStatus } from "@prisma/client";
import { randomBytes } from "crypto";

// Type for user with brand profile
type UserWithBrand = {
  id: string;
  name: string | null;
  whatsappNumber: string | null;
  status: UserStatus;
  conversationState: ConversationState;
  pendingPostId: string | null;
  editingPlatform: string | null;
  creditBalance: any;
  setupToken: string | null;
  setupTokenExpiry: Date | null;
  brandProfile: {
    id: string;
    businessName: string | null;
    description: string | null;
    primaryTone: string | null;
    toneModifiers: string[];
    noGoTopics: string[];
  } | null;
  connectedAccounts: { platform: string }[];
};

// Onboarding messages
const MESSAGES = {
  welcome: `Welcome to Kaziki Social! 🎉

I turn your photos into ready-to-post captions for Instagram, Facebook, TikTok, LinkedIn & WhatsApp.

*You've got $5 in free credits to start!* That's about 20 posts at ~$0.25 each.

Let's get you set up. What's your name?`,

  askBusiness: (name: string) =>
    `Hi ${name}! What's your business called?`,

  askDescription: (businessName: string) =>
    `Love it! What does ${businessName} do?

(e.g. "We're a specialty coffee shop in Cape Town")`,

  askTone: `How would you describe your brand's voice?

1️⃣ Professional & polished
2️⃣ Friendly & warm
3️⃣ Fun & playful

(or type "bold" for Bold & edgy)`,

  askPlatforms: `Which platforms do you post to?

Reply with numbers (e.g. "1,2"):
1️⃣ Instagram
2️⃣ Facebook
3️⃣ TikTok
4️⃣ LinkedIn
5️⃣ All of them`,

  askConstraints: `Almost done! Any words or topics to avoid?

(e.g. "don't mention competitors, avoid slang")

Type SKIP if none.`,

  profileSummary: (profile: {
    name: string;
    businessName: string;
    description: string;
    tone: string;
    platforms: string[];
    constraints: string[];
  }) => {
    const platformNames = profile.platforms.join(", ");
    const constraintList =
      profile.constraints.length > 0
        ? profile.constraints.map((c) => `• ${c}`).join("\n")
        : "None";

    return `Here's your brand profile:

━━━━━━━━━━━━━━━━━━━━━━━━━
🏪 *${profile.businessName}*
📍 ${profile.description}
🎨 ${profile.tone} tone
📱 ${platformNames}
🚫 Avoid: ${constraintList}
━━━━━━━━━━━━━━━━━━━━━━━━━

*You've got $5 in free credits* — that's about 20 posts!

Connecting your social accounts is *optional* - without them, I'll generate posts you can copy & paste.

Tap here to complete setup:`;
  },

  setupLink: (token: string) =>
    `https://social.kaziki.app/setup/${token}

(This link is yours - valid for 24 hours)`,

  awaitingSetup: (credits: number, hasConnections: boolean) => {
    const creditDisplay = credits > 0 ? `$${credits.toFixed(2)}` : "$0";
    const connectionStatus = hasConnections
      ? "✅ Social accounts connected"
      : "📱 No social accounts connected (optional)";

    if (credits === 0) {
      return `You're almost ready!

💳 Credits: ${creditDisplay}
${connectionStatus}

Your $5 free credits will be added when you complete setup:`;
    }

    return `You're all set! 🎉

💳 Credits: ${creditDisplay} (~${Math.floor(credits / 0.25)} posts)
${connectionStatus}

Send me a photo to create your first post!`;
  },

  insufficientCredits: (balance: number) =>
    `I'd love to create a post for you, but you're out of credits!

💳 Current balance: $${balance.toFixed(2)}
📊 Each post costs ~$0.25

Add more here:`,

  creditsLink: (token: string) =>
    `https://social.kaziki.app/setup/${token}?tab=credits`,

  help: `📚 *How to use Kaziki:*

📸 Send a photo → I create posts for all your platforms

*After I generate posts:*
• YES - approve & use
• 1-5 - edit that platform
• REDO - regenerate all
• SKIP - exclude a platform`,

  credits: (balance: number, postsCreated: number) =>
    `💳 *Your Balance*

Credits: $${balance.toFixed(2)} (~${Math.floor(balance / 0.25)} posts left)
Posts created: ${postsCreated}

Each post costs ~$0.25

Need more? Type LOGIN to add credits.`,

  settings: (profile: {
    businessName: string;
    platforms: string[];
    tone: string;
  }) =>
    `⚙️ *Your Settings*

Business: ${profile.businessName}
Platforms: ${profile.platforms.join(", ")}
Tone: ${profile.tone}

To change these, type LOGIN to access your dashboard.`,

  loginLink: (token: string) =>
    `🔗 Here's your login link (valid for 15 minutes):

https://social.kaziki.app/setup/${token}

Use this to:
• Add more credits
• Connect social accounts
• Edit your brand profile`,
};

// Tone mapping - handles button responses, numbers, and text
const TONE_MAP: Record<string, string> = {
  "1": "professional",
  "2": "friendly",
  "3": "playful",
  "4": "edgy",
  professional: "professional",
  "professional & polished": "professional",
  friendly: "friendly",
  "friendly & warm": "friendly",
  playful: "playful",
  "fun & playful": "playful",
  edgy: "edgy",
  "bold & edgy": "edgy",
  bold: "edgy",
};

const TONE_DISPLAY: Record<string, string> = {
  professional: "Professional & polished",
  friendly: "Friendly & warm",
  playful: "Fun & playful",
  edgy: "Bold & edgy",
};

// Platform mapping
const PLATFORM_MAP: Record<string, string> = {
  "1": "instagram",
  "2": "facebook",
  "3": "tiktok",
  "4": "linkedin",
  instagram: "instagram",
  facebook: "facebook",
  tiktok: "tiktok",
  linkedin: "linkedin",
};

const PLATFORM_DISPLAY: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
};

/**
 * Generate a secure setup token
 */
function generateSetupToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Parse platform selection input (e.g., "1,2" or "1 2" or "instagram, facebook")
 */
function parsePlatformSelection(input: string): string[] {
  const normalized = input.toLowerCase().trim();

  // Check for "all" or "5"
  if (normalized === "5" || normalized === "all") {
    return ["instagram", "facebook", "tiktok", "linkedin"];
  }

  // Split by comma, space, or both
  const parts = normalized.split(/[,\s]+/).filter(Boolean);

  const platforms: string[] = [];
  for (const part of parts) {
    const platform = PLATFORM_MAP[part];
    if (platform && !platforms.includes(platform)) {
      platforms.push(platform);
    }
  }

  return platforms;
}

/**
 * Handle new user - start onboarding
 */
export async function handleNewUser(phoneNumber: string): Promise<void> {
  // Create user record
  await prisma.user.create({
    data: {
      whatsappNumber: phoneNumber,
      status: "ONBOARDING",
      conversationState: "ONBOARDING_NAME",
    },
  });

  await sendWhatsAppMessage(phoneNumber, MESSAGES.welcome);
}

/**
 * Handle onboarding flow based on current state
 */
export async function handleOnboarding(
  user: UserWithBrand,
  message: string
): Promise<void> {
  const phoneNumber = user.whatsappNumber!;
  const trimmed = message.trim();

  switch (user.conversationState) {
    case "ONBOARDING_NAME":
      await handleNameInput(user, trimmed);
      break;

    case "ONBOARDING_BUSINESS":
      await handleBusinessInput(user, trimmed);
      break;

    case "ONBOARDING_DESCRIPTION":
      await handleDescriptionInput(user, trimmed);
      break;

    case "ONBOARDING_TONE":
      await handleToneInput(user, trimmed);
      break;

    case "ONBOARDING_PLATFORMS":
      await handlePlatformsInput(user, trimmed);
      break;

    case "ONBOARDING_CONSTRAINTS":
      await handleConstraintsInput(user, trimmed);
      break;

    default:
      // Shouldn't happen, but restart onboarding
      await prisma.user.update({
        where: { id: user.id },
        data: { conversationState: "ONBOARDING_NAME" },
      });
      await sendWhatsAppMessage(phoneNumber, MESSAGES.welcome);
  }
}

async function handleNameInput(user: UserWithBrand, name: string): Promise<void> {
  const phoneNumber = user.whatsappNumber!;

  // Save name and move to next step
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name,
      conversationState: "ONBOARDING_BUSINESS",
    },
  });

  await sendWhatsAppMessage(phoneNumber, MESSAGES.askBusiness(name));
}

async function handleBusinessInput(
  user: UserWithBrand,
  businessName: string
): Promise<void> {
  const phoneNumber = user.whatsappNumber!;

  // Create or update brand profile (find existing or create new default)
  const existingProfile = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (existingProfile) {
    await prisma.brandProfile.update({
      where: { id: existingProfile.id },
      data: { businessName },
    });
  } else {
    await prisma.brandProfile.create({
      data: {
        userId: user.id,
        name: businessName || "My Business",
        businessName,
        isDefault: true,
      },
    });
  }

  // Move to next step
  await prisma.user.update({
    where: { id: user.id },
    data: { conversationState: "ONBOARDING_DESCRIPTION" },
  });

  await sendWhatsAppMessage(phoneNumber, MESSAGES.askDescription(businessName));
}

async function handleDescriptionInput(
  user: UserWithBrand,
  description: string
): Promise<void> {
  const phoneNumber = user.whatsappNumber!;

  // Update the user's brand profile
  const profile = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (profile) {
    await prisma.brandProfile.update({
      where: { id: profile.id },
      data: { description },
    });
  }

  // Move to next step
  await prisma.user.update({
    where: { id: user.id },
    data: { conversationState: "ONBOARDING_TONE" },
  });

  // Send tone options with buttons (only 3 buttons allowed, so we use the main ones)
  await sendWhatsAppWithButtons(
    phoneNumber,
    "How would you describe your brand's voice?\n\nPick one that feels right:",
    [
      { id: "1", title: "Professional" },
      { id: "2", title: "Friendly & Warm" },
      { id: "3", title: "Fun & Playful" },
    ],
    "Brand Voice"
  );
}

async function handleToneInput(user: UserWithBrand, input: string): Promise<void> {
  const phoneNumber = user.whatsappNumber!;
  const tone = TONE_MAP[input.toLowerCase()];

  if (!tone) {
    await sendWhatsAppMessage(
      phoneNumber,
      "Please reply with a number (1-4) or the tone name."
    );
    return;
  }

  // Update brand profile (find first then update by id)
  const profileToUpdate = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (profileToUpdate) {
    await prisma.brandProfile.update({
      where: { id: profileToUpdate.id },
      data: { primaryTone: tone },
    });
  }

  // Move to next step
  await prisma.user.update({
    where: { id: user.id },
    data: { conversationState: "ONBOARDING_PLATFORMS" },
  });

  await sendWhatsAppMessage(phoneNumber, MESSAGES.askPlatforms);
}

async function handlePlatformsInput(
  user: UserWithBrand,
  input: string
): Promise<void> {
  const phoneNumber = user.whatsappNumber!;
  const platforms = parsePlatformSelection(input);

  if (platforms.length === 0) {
    await sendWhatsAppMessage(
      phoneNumber,
      "Please reply with numbers (e.g. \"1,2\") or platform names."
    );
    return;
  }

  // Store platforms in brand profile as tone modifiers (temporary storage)
  // In production, you might want a separate field for this
  const platformProfile = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (platformProfile) {
    await prisma.brandProfile.update({
      where: { id: platformProfile.id },
      data: {
        toneModifiers: platforms, // Reusing this field for now
      },
    });
  }

  // Move to next step
  await prisma.user.update({
    where: { id: user.id },
    data: { conversationState: "ONBOARDING_CONSTRAINTS" },
  });

  await sendWhatsAppWithButtons(
    phoneNumber,
    MESSAGES.askConstraints,
    [
      { id: "skip", title: "Skip" },
    ],
    "Almost done!"
  );
}

async function handleConstraintsInput(
  user: UserWithBrand,
  input: string
): Promise<void> {
  const phoneNumber = user.whatsappNumber!;
  const upperInput = input.toUpperCase();

  // Parse constraints (skip means empty array)
  const constraints =
    upperInput === "SKIP" || upperInput === "NONE"
      ? []
      : input
          .split(/[,\n]+/)
          .map((c) => c.trim())
          .filter(Boolean);

  // Update brand profile (find first then update by id)
  const constraintsProfile = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
  if (constraintsProfile) {
    await prisma.brandProfile.update({
      where: { id: constraintsProfile.id },
      data: { noGoTopics: constraints },
    });
  }

  // Generate setup token
  const setupToken = generateSetupToken();
  const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  // Update user status
  await prisma.user.update({
    where: { id: user.id },
    data: {
      status: "AWAITING_SETUP",
      conversationState: "IDLE",
      setupToken,
      setupTokenExpiry: tokenExpiry,
      onboardingComplete: true,
    },
  });

  // Get brand profile for summary (use findFirst since userId is not unique)
  const brandProfile = await prisma.brandProfile.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  if (!brandProfile) return;

  // Build profile summary
  const platforms = (brandProfile.toneModifiers || []).map(
    (p) => PLATFORM_DISPLAY[p] || p
  );
  const tone = TONE_DISPLAY[brandProfile.primaryTone || "friendly"] || "Friendly";

  const summary = MESSAGES.profileSummary({
    name: user.name || "there",
    businessName: brandProfile.businessName || "Your Business",
    description: brandProfile.description || "No description",
    tone,
    platforms,
    constraints,
  });

  await sendWhatsAppMessage(phoneNumber, summary);
  // Send setup link with button
  await sendWhatsAppWithButtons(
    phoneNumber,
    MESSAGES.setupLink(setupToken),
    [
      { id: "help", title: "Need Help?" },
    ]
  );
}

/**
 * Handle user who needs to complete setup (add credits)
 */
export async function handleAwaitingSetup(user: UserWithBrand): Promise<void> {
  const phoneNumber = user.whatsappNumber!;
  const credits = Number(user.creditBalance);
  const hasConnections = user.connectedAccounts.length > 0;

  // Generate new setup token if needed
  let token = user.setupToken;
  if (!token || (user.setupTokenExpiry && new Date() > user.setupTokenExpiry)) {
    token = generateSetupToken();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        setupToken: token,
        setupTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
  }

  const message = MESSAGES.awaitingSetup(credits, hasConnections);

  if (credits === 0) {
    await sendWhatsAppWithButtons(
      phoneNumber,
      message + "\n\n" + MESSAGES.creditsLink(token!),
      [
        { id: "help", title: "Need Help?" },
      ]
    );
  } else {
    await sendWhatsAppWithButtons(
      phoneNumber,
      message,
      [
        { id: "help", title: "Help" },
        { id: "credits", title: "Check Balance" },
      ]
    );
  }
}

/**
 * Handle account commands (HELP, CREDITS, LOGIN, SETTINGS)
 */
export async function handleAccountCommand(
  user: UserWithBrand,
  command: string
): Promise<boolean> {
  const phoneNumber = user.whatsappNumber!;
  const upperCommand = command.toUpperCase().trim();

  switch (upperCommand) {
    case "HELP":
      await sendWhatsAppWithButtons(
        phoneNumber,
        MESSAGES.help,
        [
          { id: "credits", title: "Check Balance" },
          { id: "login", title: "Open Dashboard" },
          { id: "settings", title: "View Settings" },
        ],
        "Quick Actions"
      );
      return true;

    case "CREDITS":
    case "BALANCE":
      const postCount = await prisma.post.count({
        where: { userId: user.id, status: "published" },
      });
      await sendWhatsAppMessage(
        phoneNumber,
        MESSAGES.credits(Number(user.creditBalance), postCount)
      );
      return true;

    case "LOGIN":
    case "DASHBOARD":
    case "WEB":
      // Generate new token
      const token = generateSetupToken();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          setupToken: token,
          setupTokenExpiry: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
        },
      });
      await sendWhatsAppMessage(phoneNumber, MESSAGES.loginLink(token));
      return true;

    case "SETTINGS":
      if (user.brandProfile) {
        const platforms = (user.brandProfile.toneModifiers || []).map(
          (p: string) => PLATFORM_DISPLAY[p] || p
        );
        const tone =
          TONE_DISPLAY[user.brandProfile.primaryTone || "friendly"] || "Friendly";
        await sendWhatsAppMessage(
          phoneNumber,
          MESSAGES.settings({
            businessName: user.brandProfile.businessName || "Not set",
            platforms,
            tone,
          })
        );
      } else {
        await sendWhatsAppMessage(
          phoneNumber,
          "No settings found. Type LOGIN to set up your profile."
        );
      }
      return true;

    default:
      return false;
  }
}

/**
 * Check if user has sufficient credits
 */
export async function checkCredits(
  user: UserWithBrand,
  requiredCredits: number = 1
): Promise<boolean> {
  const phoneNumber = user.whatsappNumber!;
  const balance = Number(user.creditBalance);

  if (balance < requiredCredits) {
    // Generate setup token for credits link
    const token = generateSetupToken();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        setupToken: token,
        setupTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    await sendWhatsAppMessage(phoneNumber, MESSAGES.insufficientCredits(balance));
    await sendWhatsAppMessage(phoneNumber, MESSAGES.creditsLink(token));
    return false;
  }

  return true;
}

/**
 * Update conversation state
 */
export async function setConversationState(
  userId: string,
  state: ConversationState,
  extra?: {
    pendingPostId?: string;
    editingPlatform?: string;
  }
): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      conversationState: state,
      pendingPostId: extra?.pendingPostId,
      editingPlatform: extra?.editingPlatform,
    },
  });
}

/**
 * Clear conversation state (back to IDLE)
 */
export async function clearConversationState(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      conversationState: "IDLE",
      pendingPostId: null,
      editingPlatform: null,
    },
  });
}

/**
 * Mark user as active (has credits)
 */
export async function activateUser(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      status: "ACTIVE",
    },
  });
}
