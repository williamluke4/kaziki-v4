import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/db";
import { uploadMedia, validateMedia, getContentType, isVideo } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const userContext = formData.get("context") as string | null;
    const tone = formData.get("tone") as string | null;
    const brandProfileId = formData.get("brandProfileId") as string | null;

    // Platform selections (default to true if not specified)
    const includeInstagram = formData.get("instagram") !== "false";
    const includeFacebook = formData.get("facebook") !== "false";
    const includeTiktok = formData.get("tiktok") !== "false";
    const includeLinkedin = formData.get("linkedin") !== "false";
    const includeWhatsapp = formData.get("whatsapp") !== "false";
    const includeX = formData.get("x") !== "false";
    const includeBluesky = formData.get("bluesky") !== "false";
    const includeThreads = formData.get("threads") !== "false";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Brand profile is required
    if (!brandProfileId) {
      return NextResponse.json({ error: "Brand profile is required" }, { status: 400 });
    }

    // Verify brand profile belongs to user
    const brandProfile = await prisma.brandProfile.findFirst({
      where: {
        id: brandProfileId,
        userId: session.user.id,
      },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    // Must select at least one platform
    if (!includeInstagram && !includeFacebook && !includeTiktok && !includeLinkedin && !includeWhatsapp && !includeX && !includeBluesky && !includeThreads) {
      return NextResponse.json({ error: "Please select at least one platform" }, { status: 400 });
    }

    const contentType = file.type || getContentType(file.name);
    const validation = validateMedia(contentType, file.size);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Supabase Storage (private bucket)
    const uploadResult = await uploadMedia(
      buffer,
      file.name,
      contentType,
      session.user.id
    );

    // Determine media type and calculate cost based on selected platforms
    const mediaType = isVideo(contentType) ? "video" : "image";
    const selectedPlatforms: string[] = [];
    if (includeInstagram) selectedPlatforms.push("instagram");
    if (includeFacebook) selectedPlatforms.push("facebook");
    if (includeTiktok) selectedPlatforms.push("tiktok");
    if (includeLinkedin) selectedPlatforms.push("linkedin");
    if (includeWhatsapp) selectedPlatforms.push("whatsapp");
    if (includeX) selectedPlatforms.push("x");
    if (includeBluesky) selectedPlatforms.push("bluesky");
    if (includeThreads) selectedPlatforms.push("threads");

    // Calculate cost: base $0.20 (or $0.40 for video) + $0.02 per additional platform
    const baseRate = mediaType === "video" ? 0.40 : 0.20;
    const platformCost = baseRate + Math.max(0, selectedPlatforms.length - 1) * 0.02;

    // Create post record - store the storage key, not the URL
    const post = await prisma.post.create({
      data: {
        userId: session.user.id,
        brandProfileId: brandProfileId,
        mediaUrl: uploadResult.key, // Store storage key, generate signed URLs on-demand
        thumbnailKey: uploadResult.thumbnailKey || null, // Store thumbnail key if generated
        previewKey: uploadResult.previewKey || null, // Store preview key (800px) for quick loading
        mediaType,
        status: "processing",
        estimatedCost: platformCost,
        userContext: userContext || null,
        instagramIncluded: includeInstagram,
        facebookIncluded: includeFacebook,
        tiktokIncluded: includeTiktok,
        linkedinIncluded: includeLinkedin,
        whatsappIncluded: includeWhatsapp,
        xIncluded: includeX,
        blueskyIncluded: includeBluesky,
        threadsIncluded: includeThreads,
      },
    });

    // Trigger internal processing API (async, fire and forget)
    const processPayload = {
      post_id: post.id,
      user_id: session.user.id,
      brand_profile_id: brandProfileId,
      media_key: uploadResult.key,
      media_type: mediaType,
      user_context: userContext || null,
      tone: tone || brandProfile.primaryTone || "broadly_appealing",
      platforms: {
        instagram: includeInstagram,
        facebook: includeFacebook,
        tiktok: includeTiktok,
        linkedin: includeLinkedin,
        whatsapp: includeWhatsapp,
        x: includeX,
        bluesky: includeBluesky,
        threads: includeThreads,
      },
    };

    // Use internal processing API to generate AI content
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    fetch(`${baseUrl}/api/internal/process`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.INTERNAL_API_KEY}`,
      },
      body: JSON.stringify(processPayload),
    }).catch(async (error) => {
      // If fetch fails, mark post as failed so it doesn't hang in processing
      console.error("Processing fetch failed:", error);
      try {
        await prisma.post.update({
          where: { id: post.id },
          data: { status: "failed" },
        });
      } catch {
        // Ignore update errors
      }
    });

    return NextResponse.json({
      postId: post.id,
      mediaUrl: uploadResult.signedUrl, // Return signed URL for immediate display
      status: "processing",
    });
  } catch (error) {
    console.error("Upload error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Upload failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}
