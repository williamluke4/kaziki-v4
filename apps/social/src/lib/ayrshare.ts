const AYRSHARE_API_KEY = process.env.AYRSHARE_API_KEY;
const AYRSHARE_BASE_URL = "https://api.ayrshare.com/api";

export interface AyrsharePostResult {
  status: string;
  id?: string;
  postIds?: Record<string, string>;
  errors?: Record<string, string>;
}

export interface AyrshareProfile {
  profileKey: string;
  activeSocialAccounts: string[];
}

/**
 * Generate JWT for user to connect their social accounts via Ayrshare
 */
export async function generateUserJWT(userId: string): Promise<{ url: string }> {
  const response = await fetch(`${AYRSHARE_BASE_URL}/profiles/generateJWT`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      domain: "social.kaziki.app",
      privateKey: process.env.AYRSHARE_PRIVATE_KEY,
      profileKey: userId,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ayrshare JWT generation failed: ${error}`);
  }

  return response.json();
}

/**
 * Get or create a user profile in Ayrshare
 */
export async function getOrCreateProfile(userId: string, title?: string): Promise<AyrshareProfile> {
  // First, try to get the profile
  const getResponse = await fetch(`${AYRSHARE_BASE_URL}/profiles/${userId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
    },
  });

  if (getResponse.ok) {
    return getResponse.json();
  }

  // Profile doesn't exist, create it
  const createResponse = await fetch(`${AYRSHARE_BASE_URL}/profiles/profile`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      profileKey: userId,
      title: title || `User ${userId}`,
    }),
  });

  if (!createResponse.ok) {
    const error = await createResponse.text();
    throw new Error(`Ayrshare profile creation failed: ${error}`);
  }

  return createResponse.json();
}

/**
 * Publish a post to connected social platforms
 */
export async function publishPost(
  profileKey: string,
  platforms: string[],
  caption: string,
  mediaUrls: string[],
  hashtags: string[],
  scheduledDate?: string
): Promise<AyrsharePostResult> {
  const body: Record<string, unknown> = {
    post: caption,
    platforms,
    mediaUrls,
    profileKey,
  };

  // Add hashtags if present
  if (hashtags.length > 0) {
    // Ayrshare expects hashtags in the post text or as separate field
    body.hashtags = hashtags;
  }

  if (scheduledDate) {
    body.scheduleDate = scheduledDate;
  }

  const response = await fetch(`${AYRSHARE_BASE_URL}/post`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ayrshare post failed: ${error}`);
  }

  return response.json();
}

/**
 * Get connected accounts for a user profile
 */
export async function getConnectedAccounts(profileKey: string): Promise<string[]> {
  const response = await fetch(`${AYRSHARE_BASE_URL}/profiles/${profileKey}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
    },
  });

  if (!response.ok) {
    return [];
  }

  const profile = await response.json();
  return profile.activeSocialAccounts || [];
}

/**
 * Delete a scheduled post
 */
export async function deletePost(postId: string, profileKey: string): Promise<boolean> {
  const response = await fetch(`${AYRSHARE_BASE_URL}/post`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: postId,
      profileKey,
    }),
  });

  return response.ok;
}

/**
 * Get analytics for a post
 */
export async function getPostAnalytics(
  postId: string,
  platforms: string[],
  profileKey: string
): Promise<Record<string, unknown>> {
  const response = await fetch(`${AYRSHARE_BASE_URL}/analytics/post`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${AYRSHARE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: postId,
      platforms,
      profileKey,
    }),
  });

  if (!response.ok) {
    return {};
  }

  return response.json();
}
