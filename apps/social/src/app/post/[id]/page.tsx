"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Instagram,
  Facebook,
  RefreshCw,
  X,
  Clock,
  Sparkles,
  ChevronLeft,
  Loader2,
  Check,
  Copy,
  ClipboardCheck,
} from "lucide-react";

interface Post {
  id: string;
  mediaUrl: string;
  mediaType: string;
  status: string;
  instagramCaption: string;
  instagramHashtags: string[];
  instagramIncluded: boolean;
  facebookCaption: string;
  facebookHashtags: string[];
  facebookIncluded: boolean;
  tiktokCaption: string;
  tiktokHashtags: string[];
  tiktokIncluded: boolean;
  estimatedCost: number;
  imageAnalysis: string;
}

export default function PostPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.id as string;

  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [hasConnectedAccounts, setHasConnectedAccounts] = useState(false);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  // Editable state
  const [instagramCaption, setInstagramCaption] = useState("");
  const [instagramHashtags, setInstagramHashtags] = useState<string[]>([]);
  const [instagramIncluded, setInstagramIncluded] = useState(true);

  const [facebookCaption, setFacebookCaption] = useState("");
  const [facebookHashtags, setFacebookHashtags] = useState<string[]>([]);
  const [facebookIncluded, setFacebookIncluded] = useState(true);

  const [tiktokCaption, setTiktokCaption] = useState("");
  const [tiktokHashtags, setTiktokHashtags] = useState<string[]>([]);
  const [tiktokIncluded, setTiktokIncluded] = useState(true);

  useEffect(() => {
    fetchPost();
    fetchConnectedAccounts();
  }, [postId]);

  const fetchConnectedAccounts = async () => {
    try {
      const response = await fetch("/api/accounts");
      if (response.ok) {
        const accounts = await response.json();
        setHasConnectedAccounts(accounts.length > 0);
      }
    } catch {
      // Silently fail - assume no connected accounts
    }
  };

  const fetchPost = async () => {
    try {
      const response = await fetch(`/api/posts/${postId}`);
      if (!response.ok) throw new Error("Post not found");

      const data = await response.json();
      setPost(data);

      // Initialize editable state
      setInstagramCaption(data.instagramCaption || "");
      setInstagramHashtags(data.instagramHashtags || []);
      setInstagramIncluded(data.instagramIncluded ?? true);

      setFacebookCaption(data.facebookCaption || "");
      setFacebookHashtags(data.facebookHashtags || []);
      setFacebookIncluded(data.facebookIncluded ?? true);

      setTiktokCaption(data.tiktokCaption || "");
      setTiktokHashtags(data.tiktokHashtags || []);
      setTiktokIncluded(data.tiktokIncluded ?? true);
    } catch {
      toast.error("Failed to load post");
    } finally {
      setIsLoading(false);
    }
  };

  const saveChanges = async () => {
    setIsSaving(true);
    try {
      await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagramCaption,
          instagramHashtags,
          instagramIncluded,
          facebookCaption,
          facebookHashtags,
          facebookIncluded,
          tiktokCaption,
          tiktokHashtags,
          tiktokIncluded,
        }),
      });
      toast.success("Changes saved");
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const regenerateAll = async () => {
    setIsRegenerating(true);
    try {
      await fetch(`/api/posts/${postId}/regenerate`, { method: "POST" });
      toast.success("Regenerating posts...");
      await fetchPost();
    } catch {
      toast.error("Failed to regenerate");
    } finally {
      setIsRegenerating(false);
    }
  };

  const approveAndPublish = async () => {
    setIsPublishing(true);
    try {
      const response = await fetch(`/api/posts/${postId}/approve`, {
        method: "POST",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to publish");
      }

      toast.success("Publishing to your accounts...");
      router.push("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to publish");
    } finally {
      setIsPublishing(false);
    }
  };

  const removeHashtag = (platform: string, tag: string) => {
    if (platform === "instagram") {
      setInstagramHashtags(instagramHashtags.filter((t) => t !== tag));
    } else if (platform === "facebook") {
      setFacebookHashtags(facebookHashtags.filter((t) => t !== tag));
    } else {
      setTiktokHashtags(tiktokHashtags.filter((t) => t !== tag));
    }
  };

  const formatPostForCopy = (platform: string): string => {
    let caption = "";
    let hashtags: string[] = [];

    if (platform === "instagram") {
      caption = instagramCaption;
      hashtags = instagramHashtags;
    } else if (platform === "facebook") {
      caption = facebookCaption;
      hashtags = facebookHashtags;
    } else if (platform === "tiktok") {
      caption = tiktokCaption;
      hashtags = tiktokHashtags;
    }

    const hashtagString = hashtags.map((t) => `#${t}`).join(" ");
    return `${caption}\n\n${hashtagString}`.trim();
  };

  const copyToClipboard = async (platform: string) => {
    const text = formatPostForCopy(platform);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlatform(platform);
      toast.success(`${platform} post copied to clipboard!`);
      setTimeout(() => setCopiedPlatform(null), 2000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const copyAllPosts = async () => {
    const posts: string[] = [];

    if (instagramIncluded) {
      posts.push(`📸 INSTAGRAM:\n${formatPostForCopy("instagram")}`);
    }
    if (facebookIncluded) {
      posts.push(`📘 FACEBOOK:\n${formatPostForCopy("facebook")}`);
    }
    if (tiktokIncluded) {
      posts.push(`🎵 TIKTOK:\n${formatPostForCopy("tiktok")}`);
    }

    const allText = posts.join("\n\n---\n\n");

    try {
      await navigator.clipboard.writeText(allText);
      setCopiedPlatform("all");
      toast.success("All posts copied to clipboard!");
      setTimeout(() => setCopiedPlatform(null), 2000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const TikTokIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Post not found</p>
      </div>
    );
  }

  const includedPlatforms = [
    instagramIncluded && "Instagram",
    facebookIncluded && "Facebook",
    tiktokIncluded && "TikTok",
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()}>
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={regenerateAll}
              disabled={isRegenerating}
            >
              {isRegenerating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Regenerate All
            </Button>
            <Button onClick={saveChanges} disabled={isSaving} variant="outline">
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              onClick={copyAllPosts}
              disabled={includedPlatforms.length === 0}
            >
              {copiedPlatform === "all" ? (
                <>
                  <ClipboardCheck className="w-4 h-4 mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  Copy All
                </>
              )}
            </Button>
            {hasConnectedAccounts && (
              <Button
                onClick={approveAndPublish}
                disabled={isPublishing || includedPlatforms.length === 0}
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Approve & Publish
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Media Preview */}
          <div>
            <Card>
              <CardContent className="p-4">
                <div className="aspect-square relative bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                  {post.mediaType === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.mediaUrl}
                      alt="Post media"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.parentElement!.innerHTML = '<p class="text-gray-500">Image unavailable</p>';
                      }}
                    />
                  ) : (
                    <video
                      src={post.mediaUrl}
                      className="w-full h-full object-cover"
                      controls
                    />
                  )}
                </div>
                {post.imageAnalysis && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 text-blue-600 mb-1">
                      <Sparkles className="w-4 h-4" />
                      <span className="text-sm font-medium">AI Analysis</span>
                    </div>
                    <p className="text-sm text-gray-700">{post.imageAnalysis}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cost Estimate */}
            <Card className="mt-4">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Estimated Cost</p>
                    <p className="text-2xl font-bold">
                      ${typeof post.estimatedCost === 'number' ? post.estimatedCost.toFixed(2) : "0.30"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Publishing to</p>
                    <p className="font-medium">
                      {includedPlatforms.join(", ") || "No platforms selected"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Platform Sections */}
          <div className="space-y-6">
            {/* Instagram */}
            <Card className={!instagramIncluded ? "opacity-50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <Instagram className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">Instagram</CardTitle>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("instagram")}
                      disabled={!instagramIncluded}
                    >
                      {copiedPlatform === "instagram" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={instagramIncluded}
                        onCheckedChange={(checked) =>
                          setInstagramIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={instagramCaption}
                  onChange={(e) => setInstagramCaption(e.target.value)}
                  rows={4}
                  disabled={!instagramIncluded}
                />
                <div className="flex flex-wrap gap-2">
                  {instagramHashtags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() =>
                        instagramIncluded && removeHashtag("instagram", tag)
                      }
                    >
                      #{tag}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Facebook */}
            <Card className={!facebookIncluded ? "opacity-50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <Facebook className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">Facebook</CardTitle>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("facebook")}
                      disabled={!facebookIncluded}
                    >
                      {copiedPlatform === "facebook" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={facebookIncluded}
                        onCheckedChange={(checked) =>
                          setFacebookIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={facebookCaption}
                  onChange={(e) => setFacebookCaption(e.target.value)}
                  rows={4}
                  disabled={!facebookIncluded}
                />
                <div className="flex flex-wrap gap-2">
                  {facebookHashtags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() =>
                        facebookIncluded && removeHashtag("facebook", tag)
                      }
                    >
                      #{tag}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* TikTok */}
            <Card className={!tiktokIncluded ? "opacity-50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">
                      <TikTokIcon />
                    </div>
                    <CardTitle className="text-base">TikTok</CardTitle>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("tiktok")}
                      disabled={!tiktokIncluded}
                    >
                      {copiedPlatform === "tiktok" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={tiktokIncluded}
                        onCheckedChange={(checked) =>
                          setTiktokIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={tiktokCaption}
                  onChange={(e) => setTiktokCaption(e.target.value)}
                  rows={4}
                  disabled={!tiktokIncluded}
                />
                <div className="flex flex-wrap gap-2">
                  {tiktokHashtags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => tiktokIncluded && removeHashtag("tiktok", tag)}
                    >
                      #{tag}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Separator />

            {/* Schedule Options */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-gray-500" />
                  <span className="font-medium">Schedule</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" className="justify-start">
                    Post Now
                  </Button>
                  <Button variant="outline" className="justify-start">
                    Best Time
                  </Button>
                  <Button variant="outline" className="justify-start">
                    Custom
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
