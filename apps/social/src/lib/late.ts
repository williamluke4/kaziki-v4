/**
 * Late (getlate.dev) API Integration
 *
 * Late is a unified social media API that supports posting to 13 platforms.
 * Pricing: $33/mo for 50 profiles with unlimited posts (Accelerate plan)
 *
 * Key concepts:
 * - Profile: A container for social accounts (like a "brand" or "user")
 * - Account: A connected social media account within a profile
 * - Post: Content published across one or more accounts
 */

const LATE_API_KEY = process.env.LATE_API_KEY;
const LATE_BASE_URL = "https://getlate.dev/api/v1";

export interface LateAccount {
  _id: string;
  platform: string;
  username?: string;
  displayName?: string;
  profileImageUrl?: string;
  status: string;
}

export interface LateProfile {
  _id: string;
  name: string;
  accounts: LateAccount[];
}

export interface LatePostResult {
  _id: string;
  status: string;
  content: string;
  platforms: Array<{
    platform: string;
    accountId: string;
    status: string;
    postId?: string;
    error?: string;
  }>;
}

/**
 * Create a Late profile for a user
 * Each Kaziki user gets their own Late profile to organize their accounts
 */
export async function createProfile(name: string): Promise<LateProfile> {
  const response = await fetch(`${LATE_BASE_URL}/profiles`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Late create profile failed: ${error}`);
  }

  return response.json();
}

/**
 * Get a profile by ID
 */
export async function getProfile(profileId: string): Promise<LateProfile | null> {
  const response = await fetch(`${LATE_BASE_URL}/profiles/${profileId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
    },
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    const error = await response.text();
    throw new Error(`Late get profile failed: ${error}`);
  }

  return response.json();
}

/**
 * List all profiles
 */
export async function listProfiles(): Promise<LateProfile[]> {
  const response = await fetch(`${LATE_BASE_URL}/profiles`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Late list profiles failed: ${error}`);
  }

  const data = await response.json();
  return data.profiles || data || [];
}

/**
 * Generate OAuth URL for connecting a social account
 *
 * @param platform - The platform to connect (instagram, facebook, tiktok, etc.)
 * @param profileId - The Late profile ID to connect the account to
 * @param redirectUrl - Where to redirect after OAuth completes
 */
export async function generateAuthUrl(
  platform: string,
  profileId: string,
  redirectUrl?: string
): Promise<{ url: string }> {
  const baseUrl = process.env.NEXTAUTH_URL || "https://social.kaziki.app";
  const callback = redirectUrl || `${baseUrl}/api/accounts/callback`;

  const params = new URLSearchParams({
    profileId,
    redirect_url: callback,
  });

  // For platforms that support it, use headless mode for cleaner UX
  const headlessPlatforms = ["facebook", "linkedin", "pinterest", "googlebusiness"];
  if (headlessPlatforms.includes(platform)) {
    params.set("headless", "true");
  }

  const response = await fetch(
    `${LATE_BASE_URL}/connect/${platform}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${LATE_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Late auth URL generation failed: ${error}`);
  }

  const data = await response.json();
  return { url: data.url || data.authUrl };
}

/**
 * Get connected accounts for a profile
 */
export async function getConnectedAccounts(profileId: string): Promise<LateAccount[]> {
  const profile = await getProfile(profileId);
  if (!profile) return [];
  return profile.accounts || [];
}

/**
 * Get connected platforms for a profile (convenience function)
 */
export async function getConnectedPlatforms(profileId: string): Promise<string[]> {
  const accounts = await getConnectedAccounts(profileId);
  return accounts.map((a) => a.platform);
}

/**
 * Disconnect a social account
 */
export async function disconnectAccount(
  profileId: string,
  accountId: string
): Promise<boolean> {
  const response = await fetch(
    `${LATE_BASE_URL}/profiles/${profileId}/accounts/${accountId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${LATE_API_KEY}`,
      },
    }
  );

  return response.ok;
}

/**
 * Publish a post to connected social platforms
 */
export async function publishPost(
  profileId: string,
  platforms: string[],
  content: string,
  mediaUrls: string[],
  hashtags: string[],
  scheduledDate?: string
): Promise<LatePostResult> {
  // Get account IDs for the requested platforms
  const accounts = await getConnectedAccounts(profileId);
  const platformAccounts = accounts
    .filter((a) => platforms.includes(a.platform))
    .map((a) => ({
      platform: a.platform,
      accountId: a._id,
    }));

  if (platformAccounts.length === 0) {
    throw new Error("No connected accounts found for the requested platforms");
  }

  // Build the caption with hashtags
  let fullContent = content;
  if (hashtags.length > 0) {
    const hashtagString = hashtags
      .map((h) => (h.startsWith("#") ? h : `#${h}`))
      .join(" ");
    fullContent = `${content}\n\n${hashtagString}`;
  }

  // Build media items array
  const mediaItems = mediaUrls.map((url) => ({ url }));

  const body: Record<string, unknown> = {
    content: fullContent,
    platforms: platformAccounts,
  };

  if (mediaItems.length > 0) {
    body.mediaItems = mediaItems;
  }

  if (scheduledDate) {
    body.scheduledFor = scheduledDate;
    body.publishNow = false;
  } else {
    body.publishNow = true;
  }

  const response = await fetch(`${LATE_BASE_URL}/posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Late publish failed: ${error}`);
  }

  return response.json();
}

/**
 * Delete/cancel a scheduled post
 */
export async function deletePost(postId: string): Promise<boolean> {
  const response = await fetch(`${LATE_BASE_URL}/posts/${postId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
    },
  });

  return response.ok;
}

/**
 * Get post details including analytics
 */
export async function getPost(postId: string): Promise<LatePostResult | null> {
  const response = await fetch(`${LATE_BASE_URL}/posts/${postId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
    },
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    return null;
  }

  return response.json();
}

/**
 * Upload media and get a URL for posting
 */
export async function uploadMedia(
  profileId: string,
  filename: string,
  contentType: string
): Promise<{ uploadUrl: string; mediaUrl: string }> {
  const response = await fetch(`${LATE_BASE_URL}/media/upload-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LATE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      profileId,
      filename,
      contentType,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Late media upload URL failed: ${error}`);
  }

  const data = await response.json();
  return {
    uploadUrl: data.uploadUrl,
    mediaUrl: data.mediaUrl || data.url,
  };
}
