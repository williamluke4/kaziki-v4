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
 *
 * When using Post for Me's managed credentials, the OAuth flow is handled
 * entirely by Post for Me. After successful connection, Post for Me will
 * redirect the user back to the specified redirect URL.
 */
// Platform-specific permission mappings
// Different platforms may require different permissions or none at all
const PLATFORM_PERMISSIONS: Record<string, string[] | undefined> = {
  tiktok: ["posts", "feeds"],
  youtube: ["posts"],
  x: ["posts", "feeds"],
  bluesky: ["posts", "feeds"],
  // Meta platforms (Instagram, Facebook, Threads) - permissions handled by Meta OAuth
  instagram: undefined,
  facebook: undefined,
  threads: undefined,
  // Other platforms - let Post for Me handle defaults
  linkedin: undefined,
  pinterest: undefined,
};

// Platform-specific connection types (for Meta platforms)
const PLATFORM_CONNECTION_TYPE: Record<string, string | undefined> = {
  instagram: "instagram", // Use "instagram" for Login with Instagram, "facebook" for Login with Facebook
  facebook: "facebook",
  threads: "instagram", // Threads uses Instagram login
};

export async function generateAuthUrl(
  platform: string,
  userId: string
): Promise<{ url: string }> {
  // Note: For Quickstart projects (managed credentials), redirect_url_override is NOT supported.
  // The Project Redirect URL must be set in Post for Me Dashboard → Project Settings.
  // Set it to: https://social.kaziki.app/api/accounts/callback

  const body: Record<string, unknown> = {
    platform,
    external_id: userId,
  };

  // Only add permissions if specified for this platform
  const permissions = PLATFORM_PERMISSIONS[platform];
  if (permissions) {
    body.permissions = permissions;
  }

  // Add connection_type inside platform_data for Meta platforms (Instagram, Facebook, Threads)
  // and LinkedIn. Per API docs: connection_type is "platform-specific and located within the platform_data object"
  const connectionType = PLATFORM_CONNECTION_TYPE[platform];
  if (connectionType) {
    body.platform_data = { connection_type: connectionType };
  }

  console.log(`Generating auth URL for ${platform}:`, JSON.stringify(body));

  const response = await fetch(`${POSTFORME_BASE_URL}/social-accounts/auth-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POSTFORME_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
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
 *
 * @param userId - The user's ID (used as external_id in Post for Me)
 * @param options - Optional configuration
 * @param options.retries - Number of retry attempts (default: 0)
 * @param options.retryDelay - Delay between retries in ms (default: 1000)
 */
export async function getConnectedAccounts(
  userId: string,
  options?: { retries?: number; retryDelay?: number }
): Promise<PostForMeSocialAccount[]> {
  const retries = options?.retries ?? 0;
  const retryDelay = options?.retryDelay ?? 1000;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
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
        const errorText = await response.text();
        console.error(`Post for Me API error (attempt ${attempt + 1}/${retries + 1}):`, {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
          userId,
        });

        // If we have retries left, wait and try again
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay));
          continue;
        }
        return [];
      }

      const data = await response.json();
      const accounts = data.data || [];

      // If no accounts found and we have retries left, the account might not be available yet
      if (accounts.length === 0 && attempt < retries) {
        console.log(`No accounts found for user ${userId}, retrying in ${retryDelay}ms (attempt ${attempt + 1}/${retries + 1})`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        continue;
      }

      return accounts;
    } catch (error) {
      console.error(`Post for Me fetch error (attempt ${attempt + 1}/${retries + 1}):`, error);
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        continue;
      }
      return [];
    }
  }

  return [];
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
