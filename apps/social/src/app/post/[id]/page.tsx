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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Instagram,
  Facebook,
  Linkedin,
  MessageCircle,
  RefreshCw,
  X,
  Clock,
  Sparkles,
  ChevronLeft,
  Loader2,
  Check,
  Copy,
  ClipboardCheck,
  Send,
  Calendar,
  Zap,
  XCircle,
} from "lucide-react";

// Tone options for regeneration
const TONE_OPTIONS = [
  { value: "warm_authority", label: "Warm Authority", desc: "Confident, approachable expert" },
  { value: "confident_understated", label: "Confident but Understated", desc: "Self-assured, quiet confidence" },
  { value: "playful_energy", label: "Playful Energy", desc: "Fun, energetic, youthful" },
  { value: "quiet_luxury", label: "Quiet Luxury", desc: "Understated elegance" },
  { value: "broadly_appealing", label: "Broadly Appealing", desc: "Friendly and universal" },
];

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
  linkedinCaption: string;
  linkedinHashtags: string[];
  linkedinIncluded: boolean;
  whatsappMessage: string;
  whatsappIncluded: boolean;
  estimatedCost: number;
  imageAnalysis: string;
  scheduledFor?: string;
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
  const [regeneratingPlatform, setRegeneratingPlatform] = useState<string | null>(null);
  const [hasConnectedAccounts, setHasConnectedAccounts] = useState(false);
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);
  const [creditBalance, setCreditBalance] = useState<number | null>(null);

  // Regeneration dialog state
  const [showRegenerateDialog, setShowRegenerateDialog] = useState(false);
  const [regeneratePlatform, setRegeneratePlatform] = useState<string | null>(null);
  const [regenerateTone, setRegenerateTone] = useState("broadly_appealing");

  // Schedule state
  const [scheduleOption, setScheduleOption] = useState<"now" | "best" | "custom">("now");
  const [customDateTime, setCustomDateTime] = useState("");
  const [countdown, setCountdown] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const [linkedinCaption, setLinkedinCaption] = useState("");
  const [linkedinHashtags, setLinkedinHashtags] = useState<string[]>([]);
  const [linkedinIncluded, setLinkedinIncluded] = useState(true);

  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [whatsappIncluded, setWhatsappIncluded] = useState(true);

  useEffect(() => {
    fetchPost();
    fetchConnectedAccounts();
    fetchCreditBalance();
  }, [postId]);

  const fetchCreditBalance = async () => {
    try {
      const response = await fetch("/api/billing");
      if (response.ok) {
        const data = await response.json();
        setCreditBalance(data.creditBalance);
      }
    } catch {
      // Silently fail
    }
  };

  // Countdown timer for scheduled posts
  useEffect(() => {
    if (!post?.scheduledFor) {
      setCountdown(null);
      return;
    }

    const updateCountdown = () => {
      const scheduledTime = new Date(post.scheduledFor!).getTime();
      const now = Date.now();
      const diff = scheduledTime - now;

      if (diff <= 0) {
        setCountdown("Publishing soon...");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (hours > 24) {
        const days = Math.floor(hours / 24);
        setCountdown(`${days}d ${hours % 24}h ${minutes}m`);
      } else if (hours > 0) {
        setCountdown(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setCountdown(`${minutes}m ${seconds}s`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [post?.scheduledFor]);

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

      setLinkedinCaption(data.linkedinCaption || "");
      setLinkedinHashtags(data.linkedinHashtags || []);
      setLinkedinIncluded(data.linkedinIncluded ?? true);

      setWhatsappMessage(data.whatsappMessage || "");
      setWhatsappIncluded(data.whatsappIncluded ?? true);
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
          linkedinCaption,
          linkedinHashtags,
          linkedinIncluded,
          whatsappMessage,
          whatsappIncluded,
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
      toast.success("Regenerating all posts...");
      // Give n8n time to process
      setTimeout(() => fetchPost(), 2000);
    } catch {
      toast.error("Failed to regenerate");
    } finally {
      setIsRegenerating(false);
    }
  };

  const openRegenerateDialog = (platform: string) => {
    setRegeneratePlatform(platform);
    setRegenerateTone("broadly_appealing");
    setShowRegenerateDialog(true);
  };

  const regeneratePlatformPost = async () => {
    if (!regeneratePlatform) return;

    setShowRegenerateDialog(false);
    setRegeneratingPlatform(regeneratePlatform);

    try {
      await fetch(`/api/posts/${postId}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platforms: [regeneratePlatform],
          tone: regenerateTone,
        }),
      });
      toast.success(`Regenerating ${regeneratePlatform} post...`);
      // Give n8n time to process
      setTimeout(() => fetchPost(), 2000);
    } catch {
      toast.error(`Failed to regenerate ${regeneratePlatform}`);
    } finally {
      setRegeneratingPlatform(null);
    }
  };

  const approveAndPublish = async (scheduleFor?: Date) => {
    setIsPublishing(true);
    try {
      const response = await fetch(`/api/posts/${postId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledFor: scheduleFor?.toISOString(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to publish");
      }

      if (scheduleFor) {
        toast.success("Post scheduled successfully!");
        fetchPost(); // Refresh to show scheduled state
      } else {
        toast.success("Publishing to your accounts...");
        router.push("/dashboard/queue");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to publish");
    } finally {
      setIsPublishing(false);
    }
  };

  const cancelSchedule = async () => {
    setIsCancelling(true);
    try {
      await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "pending",
          scheduledFor: null,
        }),
      });
      toast.success("Schedule cancelled");
      fetchPost();
    } catch {
      toast.error("Failed to cancel schedule");
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePublish = () => {
    if (scheduleOption === "now") {
      approveAndPublish();
    } else if (scheduleOption === "best") {
      // Best time is roughly 2 hours from now (placeholder logic)
      const bestTime = new Date(Date.now() + 2 * 60 * 60 * 1000);
      approveAndPublish(bestTime);
    } else if (scheduleOption === "custom" && customDateTime) {
      approveAndPublish(new Date(customDateTime));
    }
  };

  const removeHashtag = (platform: string, tag: string) => {
    if (platform === "instagram") {
      setInstagramHashtags(instagramHashtags.filter((t) => t !== tag));
    } else if (platform === "facebook") {
      setFacebookHashtags(facebookHashtags.filter((t) => t !== tag));
    } else if (platform === "tiktok") {
      setTiktokHashtags(tiktokHashtags.filter((t) => t !== tag));
    } else if (platform === "linkedin") {
      setLinkedinHashtags(linkedinHashtags.filter((t) => t !== tag));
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
    } else if (platform === "linkedin") {
      caption = linkedinCaption;
      hashtags = linkedinHashtags;
    } else if (platform === "whatsapp") {
      return whatsappMessage; // WhatsApp doesn't use hashtags
    }

    const hashtagString = hashtags.map((t) => `#${t.replace(/^#/, '')}`).join(" ");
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
    if (linkedinIncluded) {
      posts.push(`💼 LINKEDIN:\n${formatPostForCopy("linkedin")}`);
    }
    if (whatsappIncluded) {
      posts.push(`💬 WHATSAPP:\n${formatPostForCopy("whatsapp")}`);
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
    linkedinIncluded && "LinkedIn",
    whatsappIncluded && "WhatsApp",
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <div className="flex items-center gap-1 sm:gap-2 flex-wrap justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={regenerateAll}
                disabled={isRegenerating}
              >
                {isRegenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span className="hidden sm:inline ml-1">Regenerate</span>
              </Button>
              <Button onClick={saveChanges} disabled={isSaving} variant="outline" size="sm">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Save</span>}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={copyAllPosts}
                disabled={includedPlatforms.length === 0}
              >
                {copiedPlatform === "all" ? (
                  <ClipboardCheck className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span className="hidden sm:inline ml-1">Copy</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Media Preview */}
          <div>
            <div className="rounded-xl overflow-hidden border bg-white shadow-sm">
              <div className="aspect-square bg-gray-100">
                {post.mediaType === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.mediaUrl}
                    alt="Post media"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.innerHTML = '<p class="text-gray-500 flex items-center justify-center h-full">Image unavailable</p>';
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
                <div className="p-4">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 text-blue-600 mb-1">
                      <Sparkles className="w-4 h-4" />
                      <span className="text-sm font-medium">AI Analysis</span>
                    </div>
                    <p className="text-sm text-gray-700">{post.imageAnalysis}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Cost & Credits */}
            <Card className="mt-4">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Credits Used</p>
                    <p className="text-2xl font-bold">
                      ${typeof post.estimatedCost === 'number' ? post.estimatedCost.toFixed(2) : "0.25"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Publishing to</p>
                    <p className="font-medium text-sm">
                      {includedPlatforms.length} platform{includedPlatforms.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                {creditBalance !== null && (
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Current Balance</span>
                      <span className="font-medium">${creditBalance.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-gray-500">After Publishing</span>
                      <span className="font-medium text-green-600">
                        ${Math.max(0, creditBalance - (post.estimatedCost || 0.25)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Platform Sections */}
          <div className="space-y-6">
            {/* Instagram */}
            <Card className={`relative overflow-hidden ${!instagramIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "instagram" && (
                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Regenerating...</span>
                  </div>
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <Instagram className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">Instagram</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("instagram")}
                      disabled={!instagramIncluded || regeneratingPlatform === "instagram"}
                    >
                      {regeneratingPlatform === "instagram" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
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
                      #{tag.replace(/^#/, '')}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Facebook */}
            <Card className={`relative overflow-hidden ${!facebookIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "facebook" && (
                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Regenerating...</span>
                  </div>
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <Facebook className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">Facebook</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("facebook")}
                      disabled={!facebookIncluded || regeneratingPlatform === "facebook"}
                    >
                      {regeneratingPlatform === "facebook" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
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
                      #{tag.replace(/^#/, '')}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* TikTok */}
            <Card className={`relative overflow-hidden ${!tiktokIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "tiktok" && (
                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Regenerating...</span>
                  </div>
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">
                      <TikTokIcon />
                    </div>
                    <CardTitle className="text-base">TikTok</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("tiktok")}
                      disabled={!tiktokIncluded || regeneratingPlatform === "tiktok"}
                    >
                      {regeneratingPlatform === "tiktok" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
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
                      #{tag.replace(/^#/, '')}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* LinkedIn */}
            <Card className={`relative overflow-hidden ${!linkedinIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "linkedin" && (
                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Regenerating...</span>
                  </div>
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center">
                      <Linkedin className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">LinkedIn</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("linkedin")}
                      disabled={!linkedinIncluded || regeneratingPlatform === "linkedin"}
                    >
                      {regeneratingPlatform === "linkedin" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("linkedin")}
                      disabled={!linkedinIncluded}
                    >
                      {copiedPlatform === "linkedin" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={linkedinIncluded}
                        onCheckedChange={(checked) =>
                          setLinkedinIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={linkedinCaption}
                  onChange={(e) => setLinkedinCaption(e.target.value)}
                  rows={4}
                  disabled={!linkedinIncluded}
                />
                <div className="flex flex-wrap gap-2">
                  {linkedinHashtags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => linkedinIncluded && removeHashtag("linkedin", tag)}
                    >
                      #{tag.replace(/^#/, '')}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* WhatsApp */}
            <Card className={`relative overflow-hidden ${!whatsappIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "whatsapp" && (
                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-medium">Regenerating...</span>
                  </div>
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                      <MessageCircle className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">WhatsApp</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("whatsapp")}
                      disabled={!whatsappIncluded || regeneratingPlatform === "whatsapp"}
                    >
                      {regeneratingPlatform === "whatsapp" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("whatsapp")}
                      disabled={!whatsappIncluded}
                    >
                      {copiedPlatform === "whatsapp" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={whatsappIncluded}
                        onCheckedChange={(checked) =>
                          setWhatsappIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                  rows={4}
                  disabled={!whatsappIncluded}
                  placeholder="Casual message for WhatsApp sharing..."
                />
                <p className="text-xs text-gray-500">WhatsApp messages are casual and don&apos;t use hashtags</p>
              </CardContent>
            </Card>

            <Separator />

            {/* Publish Section */}
            <Card className="border-2 border-slate-200 bg-slate-50 relative overflow-hidden">
              {/* Coming Soon Overlay */}
              <div className="absolute inset-0 bg-slate-100/80 z-10 flex items-center justify-center">
                <Badge variant="secondary" className="text-sm font-medium px-4 py-1 bg-slate-200">
                  Coming Soon
                </Badge>
              </div>
              <CardContent className="p-6 opacity-60">
                {/* Processing Status */}
                {post.status === "processing" && (
                  <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                    <div>
                      <p className="font-medium text-amber-800">Regenerating content...</p>
                      <p className="text-sm text-amber-600">This usually takes 10-30 seconds</p>
                    </div>
                  </div>
                )}

                {/* Ready Status */}
                {(post.status === "ready" || post.status === "pending") && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">Ready to publish</p>
                      <p className="text-sm text-green-600">Your posts are ready for review</p>
                    </div>
                  </div>
                )}

                {/* Scheduled Status */}
                {post.status === "scheduled" && post.scheduledFor && (
                  <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-green-600" />
                        <span className="font-medium text-green-800">Scheduled</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={cancelSchedule}
                        disabled={isCancelling}
                      >
                        {isCancelling ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        <span className="ml-1">Cancel</span>
                      </Button>
                    </div>
                    <p className="text-sm text-green-700 mb-1">
                      Posting on {new Date(post.scheduledFor).toLocaleDateString()} at {new Date(post.scheduledFor).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {countdown && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-2xl font-bold text-green-700">{countdown}</span>
                        <span className="text-sm text-green-600">until publish</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Publish Options - only show if not scheduled */}
                {post.status !== "scheduled" && (
                  <>
                    <div className="flex items-center gap-2 mb-4">
                      <Send className="w-5 h-5 text-blue-600" />
                      <span className="text-lg font-semibold">Publish Your Post</span>
                    </div>

                    {/* Publish Options */}
                    <div className="space-y-3 mb-6">
                      <button
                        onClick={() => setScheduleOption("now")}
                        className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                          scheduleOption === "now"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            scheduleOption === "now" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
                          }`}>
                            <Zap className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold">Post Now</p>
                            <p className="text-sm text-gray-500">Publish immediately to all platforms</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => setScheduleOption("best")}
                        className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                          scheduleOption === "best"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            scheduleOption === "best" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
                          }`}>
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold">Best Time</p>
                            <p className="text-sm text-gray-500">Schedule for optimal engagement</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => setScheduleOption("custom")}
                        className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                          scheduleOption === "custom"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            scheduleOption === "custom" ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
                          }`}>
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold">Custom Time</p>
                            <p className="text-sm text-gray-500">Choose your own date and time</p>
                          </div>
                        </div>
                      </button>

                      {scheduleOption === "custom" && (
                        <div className="pl-4 mt-2">
                          <input
                            type="datetime-local"
                            value={customDateTime}
                            onChange={(e) => setCustomDateTime(e.target.value)}
                            min={new Date().toISOString().slice(0, 16)}
                            className="w-full p-3 border rounded-lg text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Main CTA Button */}
                    <Button
                      size="lg"
                      className="w-full h-14 text-lg font-semibold"
                      onClick={handlePublish}
                      disabled={
                        isPublishing ||
                        includedPlatforms.length === 0 ||
                        post.status === "processing" ||
                        (scheduleOption === "custom" && !customDateTime)
                      }
                    >
                      {isPublishing ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin mr-2" />
                          {scheduleOption === "now" ? "Publishing..." : "Scheduling..."}
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5 mr-2" />
                          {scheduleOption === "now" ? "Publish Now" : "Schedule Post"}
                        </>
                      )}
                    </Button>

                    {!hasConnectedAccounts && (
                      <p className="text-sm text-center text-gray-500 mt-3">
                        Connect social accounts in settings to publish directly
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Regenerate Dialog */}
      <Dialog open={showRegenerateDialog} onOpenChange={setShowRegenerateDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-lg">
              Regenerate {regeneratePlatform?.charAt(0).toUpperCase()}{regeneratePlatform?.slice(1)} Post
            </DialogTitle>
            <DialogDescription className="text-sm">
              Choose a tone for the regenerated post. This will replace the current caption and hashtags.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <Label className="text-sm font-medium mb-3 block">Select Tone</Label>
            <div className="space-y-2">
              {TONE_OPTIONS.map((tone) => (
                <button
                  key={tone.value}
                  onClick={() => setRegenerateTone(tone.value)}
                  className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                    regenerateTone === tone.value
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="font-medium text-sm">{tone.label}</p>
                  <p className="text-xs text-gray-500">{tone.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setShowRegenerateDialog(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button onClick={regeneratePlatformPost} className="w-full sm:w-auto">
              <RefreshCw className="w-4 h-4 mr-2" />
              Regenerate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
