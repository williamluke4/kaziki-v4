const POSTFORME_API_KEY = process.env.POSTFORME_API_KEY;
const POSTFORME_BASE_URL = "https://api.postforme.dev/v1";

export interface PostForMePostResult {
  status: string;
  id?: string;
  postIds?: Record<string, string>;
  errors?: Record<string, string>;
}

export interface PostForMeSocialAccount {
  id: string;
  platform: string;
  username: string;
  external_id?: string;
  created_at: string;
}

/**
 * Generate OAuth URL for user to connect their social accounts
 */
export async function generateAuthUrl(
  platform: string,
  userId: string,
  redirectUrl?: string
): Promise<{ url: string }> {
  const response = await fetch(`${POSTFORME_BASE_URL}/social-accounts/auth-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POSTFORME_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      platform,
      external_id: userId,
      redirect_url_override: redirectUrl || `${process.env.NEXTAUTH_URL}/api/accounts/callback`,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Post for Me auth URL generation failed: ${error}`);
  }

  const data = await response.json();
  return { url: data.url };
}

/**
 * Get connected accounts for a user
 */
export async function getConnectedAccounts(userId: string): Promise<PostForMeSocialAccount[]> {
  const response = await fetch(
    `${POSTFORME_BASE_URL}/social-accounts?external_id=${encodeURIComponent(userId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${POSTFORME_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.data || [];
}

/**
 * Get connected platform names for a user (for backward compatibility)
 */
export async function getConnectedPlatforms(userId: string): Promise<string[]> {
  const accounts = await getConnectedAccounts(userId);
  return accounts.map((a) => a.platform);
}

/**
 * Publish a post to connected social platforms
 */
export async function publishPost(
  userId: string,
  platforms: string[],
  caption: string,
  mediaUrls: string[],
  hashtags: string[],
  scheduledDate?: string
): Promise<PostForMePostResult> {
  // Get the user's connected accounts
  const accounts = await getConnectedAccounts(userId);

  // Filter to only the requested platforms that are connected
  const socialAccountIds = accounts
    .filter((a) => platforms.includes(a.platform))
    .map((a) => a.id);

  if (socialAccountIds.length === 0) {
    throw new Error("No connected accounts found for the requested platforms");
  }

  // Build the caption with hashtags
  let fullCaption = caption;
  if (hashtags.length > 0) {
    const hashtagString = hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");
    fullCaption = `${caption}\n\n${hashtagString}`;
  }

  // Build media array
  const media = mediaUrls.map((url) => ({ url }));

  const body: Record<string, unknown> = {
    caption: fullCaption,
    social_accounts: socialAccountIds,
    media,
  };

  if (scheduledDate) {
    body.scheduled_at = scheduledDate;
  }

  const response = await fetch(`${POSTFORME_BASE_URL}/social-posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POSTFORME_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Post for Me publish failed: ${error}`);
  }

  const result = await response.json();

  // Transform response to match expected format
  return {
    status: result.status || "success",
    id: result.id,
    postIds: result.platform_data || {},
  };
}

/**
 * Delete a scheduled post
 */
export async function deletePost(postId: string): Promise<boolean> {
  const response = await fetch(`${POSTFORME_BASE_URL}/social-posts/${postId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${POSTFORME_API_KEY}`,
    },
  });

  return response.ok;
}

/**
 * Get post results/analytics
 */
export async function getPostResults(postId: string): Promise<Record<string, unknown>> {
  const response = await fetch(
    `${POSTFORME_BASE_URL}/social-post-results?post_id=${encodeURIComponent(postId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${POSTFORME_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    return {};
  }

  return response.json();
}

/**
 * Get analytics for a specific social account's posts
 */
export async function getAccountFeed(
  socialAccountId: string,
  options?: { limit?: number; expand?: string }
): Promise<Record<string, unknown>> {
  const params = new URLSearchParams();
  if (options?.limit) params.set("limit", options.limit.toString());
  if (options?.expand) params.set("expand", options.expand);

  const response = await fetch(
    `${POSTFORME_BASE_URL}/social-account-feeds/${socialAccountId}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${POSTFORME_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    return {};
  }

  return response.json();
}

/**
 * Upload media and get a URL for posting
 * Use this if you need to upload media before creating a post
 */
export async function createMediaUploadUrl(
  filename: string,
  contentType: string
): Promise<{ uploadUrl: string; mediaUrl: string }> {
  const response = await fetch(`${POSTFORME_BASE_URL}/media/create-upload-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POSTFORME_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename,
      content_type: contentType,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Post for Me media upload URL creation failed: ${error}`);
  }

  const data = await response.json();
  return {
    uploadUrl: data.upload_url,
    mediaUrl: data.media_url,
  };
}
