import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Use service role key for server-side storage operations
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const BUCKET = "media";

// Thumbnail settings
const THUMBNAIL_SIZE = 200; // 200x200 pixels
const THUMBNAIL_QUALITY = 80; // JPEG quality

// Preview settings - medium size for quick loading on post view
const PREVIEW_MAX_SIZE = 800; // Max width or height
const PREVIEW_QUALITY = 85; // JPEG quality

export interface UploadResult {
  key: string;
  signedUrl: string;
  thumbnailKey?: string;
  thumbnailUrl?: string;
  previewKey?: string;
  previewUrl?: string;
}

/**
 * Generate a thumbnail from an image buffer
 * Returns a JPEG buffer resized to THUMBNAIL_SIZE
 */
export async function generateThumbnail(imageBuffer: Buffer): Promise<Buffer> {
  return sharp(imageBuffer)
    .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, {
      fit: "cover",
      position: "center",
    })
    .jpeg({ quality: THUMBNAIL_QUALITY })
    .toBuffer();
}

/**
 * Generate a preview from an image buffer
 * Returns a JPEG buffer resized to fit within PREVIEW_MAX_SIZE
 * Maintains aspect ratio, good for quick loading on post view
 */
export async function generatePreview(imageBuffer: Buffer): Promise<Buffer> {
  return sharp(imageBuffer)
    .resize(PREVIEW_MAX_SIZE, PREVIEW_MAX_SIZE, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: PREVIEW_QUALITY })
    .toBuffer();
}

/**
 * Upload media file to Supabase Storage (private bucket)
 * For images, also generates and uploads a thumbnail
 * Returns the storage key - use getSignedMediaUrl() to get temporary access URLs
 */
export async function uploadMedia(
  file: Buffer,
  filename: string,
  contentType: string,
  userId: string
): Promise<UploadResult> {
  const timestamp = Date.now();
  const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.-]/g, "_");
  const key = `uploads/${userId}/${timestamp}-${sanitizedFilename}`;

  const { error } = await supabase.storage.from(BUCKET).upload(key, file, {
    contentType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Failed to upload media: ${error.message}`);
  }

  // Generate a signed URL valid for 24 hours for immediate use
  const signedUrl = await getSignedMediaUrl(key, 86400);

  const result: UploadResult = {
    key,
    signedUrl,
  };

  // Generate and upload thumbnail and preview for images
  if (isImage(contentType) && contentType !== "image/gif") {
    const baseFilename = sanitizedFilename.replace(/\.[^.]+$/, "");

    // Generate thumbnail (200x200)
    try {
      const thumbnailBuffer = await generateThumbnail(file);
      const thumbnailKey = `thumbnails/${userId}/${timestamp}-${baseFilename}.jpg`;

      const { error: thumbError } = await supabase.storage
        .from(BUCKET)
        .upload(thumbnailKey, thumbnailBuffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!thumbError) {
        result.thumbnailKey = thumbnailKey;
        result.thumbnailUrl = await getSignedMediaUrl(thumbnailKey, 86400);
      } else {
        console.error("Failed to upload thumbnail:", thumbError.message);
      }
    } catch (thumbGenError) {
      console.error("Failed to generate thumbnail:", thumbGenError);
      // Continue without thumbnail - original image will be used as fallback
    }

    // Generate preview (800px max)
    try {
      const previewBuffer = await generatePreview(file);
      const previewKey = `previews/${userId}/${timestamp}-${baseFilename}.jpg`;

      const { error: previewError } = await supabase.storage
        .from(BUCKET)
        .upload(previewKey, previewBuffer, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (!previewError) {
        result.previewKey = previewKey;
        result.previewUrl = await getSignedMediaUrl(previewKey, 86400);
      } else {
        console.error("Failed to upload preview:", previewError.message);
      }
    } catch (previewGenError) {
      console.error("Failed to generate preview:", previewGenError);
      // Continue without preview - original image will be used as fallback
    }
  }

  return result;
}

/**
 * Get a signed URL for private media access
 */
export async function getSignedMediaUrl(
  key: string,
  expiresIn = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(key, expiresIn);

  if (error) {
    throw new Error(`Failed to create signed URL: ${error.message}`);
  }

  return data.signedUrl;
}

/**
 * Delete media from Supabase Storage
 */
export async function deleteMedia(key: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([key]);

  if (error) {
    throw new Error(`Failed to delete media: ${error.message}`);
  }
}

/**
 * Download media from URL and return as buffer
 */
export async function downloadMedia(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download media: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Get content type from filename
 */
export function getContentType(filename: string): string {
  const ext = filename.toLowerCase().split(".").pop();
  const types: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    mp4: "video/mp4",
    mov: "video/quicktime",
    avi: "video/x-msvideo",
    webm: "video/webm",
  };
  return types[ext || ""] || "application/octet-stream";
}

/**
 * Check if file is an image
 */
export function isImage(contentType: string): boolean {
  return contentType.startsWith("image/");
}

/**
 * Check if file is a video
 */
export function isVideo(contentType: string): boolean {
  return contentType.startsWith("video/");
}

/**
 * Supported image formats for Claude API
 */
const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

/**
 * Check if image format is supported by Claude API
 */
export function isSupportedImageFormat(contentType: string): boolean {
  return SUPPORTED_IMAGE_TYPES.includes(contentType);
}

/**
 * Validate file type and size
 */
export function validateMedia(
  contentType: string,
  size: number
): { valid: boolean; error?: string } {
  const maxImageSize = 10 * 1024 * 1024; // 10MB
  const maxVideoSize = 100 * 1024 * 1024; // 100MB

  // Check for HEIC/HEIF format specifically (common on iPhones)
  if (contentType === "image/heic" || contentType === "image/heif") {
    return {
      valid: false,
      error: "HEIC/HEIF format not supported. Please convert to JPG or PNG before uploading.",
    };
  }

  // Check if it's a supported image format
  if (isImage(contentType) && !isSupportedImageFormat(contentType)) {
    return {
      valid: false,
      error: "Unsupported image format. Please use JPG, PNG, GIF, or WebP.",
    };
  }

  if (!isImage(contentType) && !isVideo(contentType)) {
    return {
      valid: false,
      error: "Invalid file type. Please upload an image or video.",
    };
  }

  if (isImage(contentType) && size > maxImageSize) {
    return {
      valid: false,
      error: "Image too large. Maximum size is 10MB.",
    };
  }

  if (isVideo(contentType) && size > maxVideoSize) {
    return {
      valid: false,
      error: "Video too large. Maximum size is 100MB.",
    };
  }

  return { valid: true };
}
