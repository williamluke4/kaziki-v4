import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const WHATSAPP_NUMBER = process.env.TWILIO_WHATSAPP_NUMBER || "whatsapp:+14155238886";

export interface WhatsAppMessage {
  to: string;
  body: string;
  mediaUrl?: string;
}

export interface QuickReplyButton {
  id: string;
  title: string; // Max 20 characters
}

export interface InteractiveButton {
  type: "reply";
  reply: {
    id: string;
    title: string;
  };
}

/**
 * Send a WhatsApp text message
 */
export async function sendWhatsAppMessage(to: string, body: string): Promise<string> {
  const message = await client.messages.create({
    from: WHATSAPP_NUMBER,
    to: `whatsapp:${to}`,
    body,
  });

  return message.sid;
}

/**
 * Send a WhatsApp interactive message with quick reply buttons
 * Buttons allow users to tap to send predefined responses
 *
 * Note: This uses Twilio's Content API for interactive messages.
 * Alternatively, you can use contentSid for pre-registered templates.
 */
export async function sendWhatsAppWithButtons(
  to: string,
  body: string,
  buttons: QuickReplyButton[],
  header?: string
): Promise<string> {
  // Build interactive message structure for WhatsApp Business API via Twilio
  const interactiveButtons: InteractiveButton[] = buttons.slice(0, 3).map((btn) => ({
    type: "reply" as const,
    reply: {
      id: btn.id,
      title: btn.title.substring(0, 20), // Max 20 chars for button titles
    },
  }));

  // Create the interactive message payload
  const contentVariables = JSON.stringify({
    1: body,
  });

  try {
    // Try sending as interactive message
    const message = await client.messages.create({
      from: WHATSAPP_NUMBER,
      to: `whatsapp:${to}`,
      contentSid: process.env.TWILIO_CONTENT_SID_BUTTONS, // Pre-registered content template
      contentVariables,
    });
    return message.sid;
  } catch {
    // Fallback to regular message with text buttons if content template not set up
    const buttonText = buttons
      .map((btn, i) => `${i + 1}️⃣ ${btn.title}`)
      .join("\n");

    const fallbackBody = header
      ? `*${header}*\n\n${body}\n\n${buttonText}`
      : `${body}\n\n${buttonText}`;

    const message = await client.messages.create({
      from: WHATSAPP_NUMBER,
      to: `whatsapp:${to}`,
      body: fallbackBody,
    });
    return message.sid;
  }
}

/**
 * Send a WhatsApp message using a Content Template
 * Content Templates must be pre-registered in Twilio Console
 */
export async function sendWhatsAppTemplate(
  to: string,
  contentSid: string,
  variables?: Record<string, string>
): Promise<string> {
  const message = await client.messages.create({
    from: WHATSAPP_NUMBER,
    to: `whatsapp:${to}`,
    contentSid,
    ...(variables && { contentVariables: JSON.stringify(variables) }),
  });

  return message.sid;
}

/**
 * Send a WhatsApp message with media
 */
export async function sendWhatsAppWithMedia(
  to: string,
  body: string,
  mediaUrl: string
): Promise<string> {
  const message = await client.messages.create({
    from: WHATSAPP_NUMBER,
    to: `whatsapp:${to}`,
    body,
    mediaUrl: [mediaUrl],
  });

  return message.sid;
}

/**
 * Format generated posts for WhatsApp display
 */
export function formatPostsForWhatsApp(
  posts: {
    instagram: { caption: string; hashtags: string[] };
    facebook: { caption: string; hashtags: string[] };
    tiktok?: { caption: string; hashtags: string[] }; // Optional - video only
    linkedin?: { caption: string; hashtags: string[] };
    whatsapp?: { message: string };
  },
  cost: number,
  balance: number
): string {
  const instagramHashtags = posts.instagram.hashtags.map((h) => `#${h}`).join(" ");
  const tiktokHashtags = posts.tiktok?.hashtags?.map((h) => `#${h}`).join(" ") || "";
  const linkedinHashtags = posts.linkedin?.hashtags?.map((h) => `#${h}`).join(" ") || "";

  let message = `Here's what I've got:

*INSTAGRAM:*
${posts.instagram.caption}
${instagramHashtags}

*FACEBOOK:*
${posts.facebook.caption}`;

  if (posts.tiktok) {
    message += `

*TIKTOK:*
${posts.tiktok.caption}
${tiktokHashtags}`;
  }

  if (posts.linkedin) {
    message += `

*LINKEDIN:*
${posts.linkedin.caption}
${linkedinHashtags}`;
  }

  if (posts.whatsapp) {
    message += `

*WHATSAPP:*
${posts.whatsapp.message}`;
  }

  message += `

💰 Cost: $${cost.toFixed(2)} (Balance: $${balance.toFixed(2)})

Reply:
✅ YES - post all
1️⃣-5️⃣ - edit platform
SKIP - remove platform
REDO - regenerate all`;

  return message;
}

/**
 * Send post preview to WhatsApp
 */
export async function sendPostPreview(
  to: string,
  mediaUrl: string,
  posts: {
    instagram: { caption: string; hashtags: string[] };
    facebook: { caption: string; hashtags: string[] };
    tiktok?: { caption: string; hashtags: string[] }; // Optional - video only
    linkedin?: { caption: string; hashtags: string[] };
    whatsapp?: { message: string };
  },
  cost: number,
  balance: number
): Promise<string> {
  // First send the media
  await sendWhatsAppWithMedia(to, "Here's your photo:", mediaUrl);

  // Then send the captions
  const body = formatPostsForWhatsApp(posts, cost, balance);
  return sendWhatsAppMessage(to, body);
}

/**
 * Send success confirmation
 */
export async function sendPublishConfirmation(
  to: string,
  platforms: string[]
): Promise<string> {
  const platformList = platforms.join(", ");
  return sendWhatsAppMessage(
    to,
    `✅ Done! Your post is now live on ${platformList}.`
  );
}

/**
 * Send error message
 */
export async function sendErrorMessage(to: string, error: string): Promise<string> {
  return sendWhatsAppMessage(
    to,
    `❌ Oops! Something went wrong: ${error}\n\nPlease try again or contact support.`
  );
}

/**
 * Parse WhatsApp command from message body
 */
export function parseWhatsAppCommand(body: string): {
  command: "approve" | "edit" | "skip" | "redo" | "hashtags" | "caption" | "unknown";
  platform?: "instagram" | "facebook" | "tiktok" | "linkedin" | "whatsapp";
  value?: string;
} {
  const trimmed = body.trim().toUpperCase();

  if (trimmed === "YES" || trimmed === "✅" || trimmed === "APPROVE") {
    return { command: "approve" };
  }

  if (trimmed === "1" || trimmed === "INSTAGRAM") {
    return { command: "edit", platform: "instagram" };
  }

  if (trimmed === "2" || trimmed === "FACEBOOK") {
    return { command: "edit", platform: "facebook" };
  }

  if (trimmed === "3" || trimmed === "TIKTOK") {
    return { command: "edit", platform: "tiktok" };
  }

  if (trimmed === "4" || trimmed === "LINKEDIN") {
    return { command: "edit", platform: "linkedin" };
  }

  if (trimmed === "5" || trimmed === "WHATSAPP") {
    return { command: "edit", platform: "whatsapp" };
  }

  if (trimmed === "SKIP") {
    return { command: "skip" };
  }

  if (trimmed === "REDO" || trimmed === "REGENERATE") {
    return { command: "redo" };
  }

  if (trimmed === "HASHTAGS" || trimmed.startsWith("#")) {
    return { command: "hashtags", value: body };
  }

  // If none of the above, treat as caption replacement
  if (body.length > 5) {
    return { command: "caption", value: body };
  }

  return { command: "unknown" };
}

/**
 * Verify Twilio webhook signature
 */
export function verifyTwilioSignature(
  signature: string,
  url: string,
  params: Record<string, string>
): boolean {
  return twilio.validateRequest(
    process.env.TWILIO_AUTH_TOKEN!,
    signature,
    url,
    params
  );
}
