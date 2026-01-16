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
  Building2,
  ExternalLink,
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
  xCaption: string;
  xIncluded: boolean;
  blueskyCaption: string;
  blueskyIncluded: boolean;
  threadsCaption: string;
  threadsIncluded: boolean;
  estimatedCost: number;
  imageAnalysis: string;
  scheduledFor?: string;
  brandProfile?: {
    id: string;
    name: string;
    businessName: string | null;
  };
}

interface BrandProfile {
  id: string;
  name: string;
  businessName: string | null;
  isDefault: boolean;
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
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);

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

  const [xCaption, setXCaption] = useState("");
  const [xIncluded, setXIncluded] = useState(true);

  const [blueskyCaption, setBlueskyCaption] = useState("");
  const [blueskyIncluded, setBlueskyIncluded] = useState(true);

  const [threadsCaption, setThreadsCaption] = useState("");
  const [threadsIncluded, setThreadsIncluded] = useState(true);

  // Original values for change detection
  const [originalValues, setOriginalValues] = useState<{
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
    xCaption: string;
    xIncluded: boolean;
    blueskyCaption: string;
    blueskyIncluded: boolean;
    threadsCaption: string;
    threadsIncluded: boolean;
  } | null>(null);

  // Check if any values have changed from original
  const hasChanges = originalValues !== null && (
    instagramCaption !== originalValues.instagramCaption ||
    JSON.stringify(instagramHashtags) !== JSON.stringify(originalValues.instagramHashtags) ||
    instagramIncluded !== originalValues.instagramIncluded ||
    facebookCaption !== originalValues.facebookCaption ||
    JSON.stringify(facebookHashtags) !== JSON.stringify(originalValues.facebookHashtags) ||
    facebookIncluded !== originalValues.facebookIncluded ||
    tiktokCaption !== originalValues.tiktokCaption ||
    JSON.stringify(tiktokHashtags) !== JSON.stringify(originalValues.tiktokHashtags) ||
    tiktokIncluded !== originalValues.tiktokIncluded ||
    linkedinCaption !== originalValues.linkedinCaption ||
    JSON.stringify(linkedinHashtags) !== JSON.stringify(originalValues.linkedinHashtags) ||
    linkedinIncluded !== originalValues.linkedinIncluded ||
    whatsappMessage !== originalValues.whatsappMessage ||
    whatsappIncluded !== originalValues.whatsappIncluded ||
    xCaption !== originalValues.xCaption ||
    xIncluded !== originalValues.xIncluded ||
    blueskyCaption !== originalValues.blueskyCaption ||
    blueskyIncluded !== originalValues.blueskyIncluded ||
    threadsCaption !== originalValues.threadsCaption ||
    threadsIncluded !== originalValues.threadsIncluded
  );

  useEffect(() => {
    fetchPost();
    fetchConnectedAccounts();
    fetchCreditBalance();
    fetchProfiles();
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

  const fetchProfiles = async () => {
    try {
      const response = await fetch("/api/brand");
      if (response.ok) {
        const data = await response.json();
        setProfiles(data.profiles || []);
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

      setXCaption(data.xCaption || "");
      setXIncluded(data.xIncluded ?? true);

      setBlueskyCaption(data.blueskyCaption || "");
      setBlueskyIncluded(data.blueskyIncluded ?? true);

      setThreadsCaption(data.threadsCaption || "");
      setThreadsIncluded(data.threadsIncluded ?? true);

      // Store original values for change detection
      setOriginalValues({
        instagramCaption: data.instagramCaption || "",
        instagramHashtags: data.instagramHashtags || [],
        instagramIncluded: data.instagramIncluded ?? true,
        facebookCaption: data.facebookCaption || "",
        facebookHashtags: data.facebookHashtags || [],
        facebookIncluded: data.facebookIncluded ?? true,
        tiktokCaption: data.tiktokCaption || "",
        tiktokHashtags: data.tiktokHashtags || [],
        tiktokIncluded: data.tiktokIncluded ?? true,
        linkedinCaption: data.linkedinCaption || "",
        linkedinHashtags: data.linkedinHashtags || [],
        linkedinIncluded: data.linkedinIncluded ?? true,
        whatsappMessage: data.whatsappMessage || "",
        whatsappIncluded: data.whatsappIncluded ?? true,
        xCaption: data.xCaption || "",
        xIncluded: data.xIncluded ?? true,
        blueskyCaption: data.blueskyCaption || "",
        blueskyIncluded: data.blueskyIncluded ?? true,
        threadsCaption: data.threadsCaption || "",
        threadsIncluded: data.threadsIncluded ?? true,
      });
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
          xCaption,
          xIncluded,
          blueskyCaption,
          blueskyIncluded,
          threadsCaption,
          threadsIncluded,
        }),
      });
      // Update original values to match current values after successful save
      setOriginalValues({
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
        xCaption,
        xIncluded,
        blueskyCaption,
        blueskyIncluded,
        threadsCaption,
        threadsIncluded,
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
    } else if (platform === "x") {
      return xCaption; // X is short, no separate hashtags
    } else if (platform === "bluesky") {
      return blueskyCaption; // Bluesky is short, no separate hashtags
    } else if (platform === "threads") {
      return threadsCaption; // Threads is short, no separate hashtags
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
    if (tiktokIncluded && post?.mediaType === "video") {
      posts.push(`🎵 TIKTOK:\n${formatPostForCopy("tiktok")}`);
    }
    if (linkedinIncluded) {
      posts.push(`💼 LINKEDIN:\n${formatPostForCopy("linkedin")}`);
    }
    if (whatsappIncluded) {
      posts.push(`💬 WHATSAPP:\n${formatPostForCopy("whatsapp")}`);
    }
    if (xIncluded) {
      posts.push(`✖️ X (TWITTER):\n${formatPostForCopy("x")}`);
    }
    if (blueskyIncluded) {
      posts.push(`🦋 BLUESKY:\n${formatPostForCopy("bluesky")}`);
    }
    if (threadsIncluded) {
      posts.push(`🧵 THREADS:\n${formatPostForCopy("threads")}`);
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
    tiktokIncluded && post?.mediaType === "video" && "TikTok",
    linkedinIncluded && "LinkedIn",
    whatsappIncluded && "WhatsApp",
    xIncluded && "X",
    blueskyIncluded && "Bluesky",
    threadsIncluded && "Threads",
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
              <Button onClick={saveChanges} disabled={!hasChanges || isSaving} variant="outline" size="sm">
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
              {(post.brandProfile && profiles.length > 1) || post.imageAnalysis ? (
                <div className="p-4 space-y-3">
                  {/* Profile Badge - only show when user has multiple profiles */}
                  {post.brandProfile && profiles.length > 1 && (
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-sm">
                        <Building2 className="w-3.5 h-3.5 mr-1.5" />
                        {post.brandProfile.name || post.brandProfile.businessName}
                      </Badge>
                    </div>
                  )}
                  {post.imageAnalysis && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2 text-blue-600 mb-1">
                        <Sparkles className="w-4 h-4" />
                        <span className="text-sm font-medium">AI Analysis</span>
                      </div>
                      <p className="text-sm text-gray-700">{post.imageAnalysis}</p>
                    </div>
                  )}
                </div>
              ) : null}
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

            {/* TikTok - Video Only */}
            {post.mediaType === "video" ? (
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
                      <Badge variant="outline" className="text-xs">Video</Badge>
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
            ) : (
              <Card className="opacity-50">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gray-400 rounded-lg flex items-center justify-center text-white">
                        <TikTokIcon />
                      </div>
                      <CardTitle className="text-base text-gray-500">TikTok</CardTitle>
                      <Badge variant="outline" className="text-xs">Video only</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-500">TikTok is only available for video uploads. Upload a video to generate TikTok content.</p>
                </CardContent>
              </Card>
            )}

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

            {/* X (Twitter) */}
            <Card className={`relative overflow-hidden ${!xIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "x" && (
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
                    <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                      <X className="w-4 h-4 text-white" />
                    </div>
                    <CardTitle className="text-base">X (Twitter)</CardTitle>
                    <Badge variant="outline" className="text-xs">280 chars</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("x")}
                      disabled={!xIncluded || regeneratingPlatform === "x"}
                    >
                      {regeneratingPlatform === "x" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("x")}
                      disabled={!xIncluded}
                    >
                      {copiedPlatform === "x" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={xIncluded}
                        onCheckedChange={(checked) =>
                          setXIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={xCaption}
                  onChange={(e) => setXCaption(e.target.value)}
                  rows={3}
                  disabled={!xIncluded}
                  maxLength={280}
                  placeholder="Punchy tweet under 280 characters..."
                />
                <p className="text-xs text-gray-500">{xCaption.length}/280 characters</p>
              </CardContent>
            </Card>

            {/* Bluesky */}
            <Card className={`relative overflow-hidden ${!blueskyIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "bluesky" && (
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
                    <div className="w-8 h-8 bg-sky-500 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z"/>
                      </svg>
                    </div>
                    <CardTitle className="text-base">Bluesky</CardTitle>
                    <Badge variant="outline" className="text-xs">300 chars</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("bluesky")}
                      disabled={!blueskyIncluded || regeneratingPlatform === "bluesky"}
                    >
                      {regeneratingPlatform === "bluesky" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("bluesky")}
                      disabled={!blueskyIncluded}
                    >
                      {copiedPlatform === "bluesky" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={blueskyIncluded}
                        onCheckedChange={(checked) =>
                          setBlueskyIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={blueskyCaption}
                  onChange={(e) => setBlueskyCaption(e.target.value)}
                  rows={3}
                  disabled={!blueskyIncluded}
                  maxLength={300}
                  placeholder="Authentic post under 300 characters..."
                />
                <p className="text-xs text-gray-500">{blueskyCaption.length}/300 characters</p>
              </CardContent>
            </Card>

            {/* Threads */}
            <Card className={`relative overflow-hidden ${!threadsIncluded ? "opacity-50" : ""}`}>
              {regeneratingPlatform === "threads" && (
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
                    <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.91 3.589 12c.027 3.086.718 5.488 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.182.408-2.256 1.33-3.024.9-.75 2.1-1.238 3.39-1.374a10.9 10.9 0 0 1 1.398-.065c.832 0 1.643.08 2.412.24.256-1.327.292-2.517.108-3.55-.257-1.44-.857-2.593-1.787-3.43C14.629 3.006 13.432 2.59 12 2.59c-2.17 0-4.107.654-5.583 1.876-1.585 1.307-2.49 3.18-2.74 5.544H1.5c.28-3.063 1.368-5.52 3.305-7.317C6.685.859 9.147.009 12 .009c2.166 0 4.08.444 5.63 1.32 1.594.9 2.815 2.177 3.585 3.755.796 1.633 1.013 3.495.646 5.538l-.027.128c.9.524 1.6 1.25 2.035 2.138.694 1.412.744 3.193.14 5.017-.554 1.668-1.562 3.032-3.008 4.063-1.57 1.121-3.584 1.73-5.978 1.808l-.037.001zm-1.418-8.674c-.808.063-1.508.299-2.01.679-.396.299-.594.669-.565 1.04.033.43.316.816.803 1.1.54.315 1.247.465 2.046.435 1.01-.055 1.757-.442 2.283-1.183.395-.557.644-1.283.771-2.223-.82-.144-1.69-.206-2.585-.148l-.743.3z"/>
                      </svg>
                    </div>
                    <CardTitle className="text-base">Threads</CardTitle>
                    <Badge variant="outline" className="text-xs">500 chars</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openRegenerateDialog("threads")}
                      disabled={!threadsIncluded || regeneratingPlatform === "threads"}
                    >
                      {regeneratingPlatform === "threads" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard("threads")}
                      disabled={!threadsIncluded}
                    >
                      {copiedPlatform === "threads" ? (
                        <ClipboardCheck className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={threadsIncluded}
                        onCheckedChange={(checked) =>
                          setThreadsIncluded(checked as boolean)
                        }
                      />
                      <Label className="text-sm">Include</Label>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={threadsCaption}
                  onChange={(e) => setThreadsCaption(e.target.value)}
                  rows={4}
                  disabled={!threadsIncluded}
                  maxLength={500}
                  placeholder="Conversational post under 500 characters..."
                />
                <p className="text-xs text-gray-500">{threadsCaption.length}/500 characters</p>
              </CardContent>
            </Card>

            <Separator />

            {/* Manual Copy Section */}
            <Card className="border-2 border-green-200 bg-green-50/30">
              <CardContent className="p-6">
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
                      <p className="font-medium text-green-800">Ready to copy</p>
                      <p className="text-sm text-green-600">Your posts are ready to copy and paste manually</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mb-4">
                  <Copy className="w-5 h-5 text-green-600" />
                  <span className="text-lg font-semibold">Copy Your Posts</span>
                </div>

                <p className="text-gray-600 mb-4">
                  Use the copy buttons on each platform above, or copy all posts at once:
                </p>

                {/* Copy All Button */}
                <Button
                  size="lg"
                  className="w-full h-14 text-lg font-semibold"
                  variant="outline"
                  onClick={copyAllPosts}
                  disabled={includedPlatforms.length === 0 || post.status === "processing"}
                >
                  {copiedPlatform === "all" ? (
                    <>
                      <ClipboardCheck className="w-5 h-5 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-5 h-5 mr-2" />
                      Copy All Posts
                    </>
                  )}
                </Button>

                <p className="text-sm text-center text-gray-500 mt-3">
                  Copy all {includedPlatforms.length} platform{includedPlatforms.length !== 1 ? 's' : ''} to clipboard
                </p>
              </CardContent>
            </Card>

            {/* Auto-Publish Section */}
            {hasConnectedAccounts && (
              <Card className="border-2 border-blue-200 bg-blue-50/30">
                <CardContent className="p-6">
                  {/* Scheduled Status */}
                  {post.status === "scheduled" && post.scheduledFor && (
                    <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Clock className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="font-medium text-blue-800">Scheduled to publish</p>
                            <p className="text-sm text-blue-600">
                              {new Date(post.scheduledFor).toLocaleString()} ({countdown})
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={cancelSchedule}
                          disabled={isCancelling}
                          className="text-red-600 hover:text-red-700"
                        >
                          {isCancelling ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 mr-1" />
                              Cancel
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Published Status */}
                  {post.status === "published" && (
                    <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                      <Check className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium text-green-800">Published</p>
                        <p className="text-sm text-green-600">This post has been published to your accounts</p>
                      </div>
                    </div>
                  )}

                  {/* Publish Controls */}
                  {(post.status === "ready" || post.status === "pending") && (
                    <>
                      <div className="flex items-center gap-2 mb-4">
                        <Send className="w-5 h-5 text-blue-600" />
                        <span className="text-lg font-semibold">Publish to Your Accounts</span>
                      </div>

                      {/* Schedule Options */}
                      <div className="space-y-3 mb-4">
                        <button
                          onClick={() => setScheduleOption("now")}
                          className={`w-full p-3 rounded-lg border-2 text-left transition-all flex items-center gap-3 ${
                            scheduleOption === "now"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <Zap className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="font-medium">Publish Now</p>
                            <p className="text-xs text-gray-500">Post immediately to selected platforms</p>
                          </div>
                        </button>

                        <button
                          onClick={() => setScheduleOption("best")}
                          className={`w-full p-3 rounded-lg border-2 text-left transition-all flex items-center gap-3 ${
                            scheduleOption === "best"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <Sparkles className="w-5 h-5 text-purple-600" />
                          <div>
                            <p className="font-medium">Best Time</p>
                            <p className="text-xs text-gray-500">Schedule for optimal engagement</p>
                          </div>
                        </button>

                        <button
                          onClick={() => setScheduleOption("custom")}
                          className={`w-full p-3 rounded-lg border-2 text-left transition-all flex items-center gap-3 ${
                            scheduleOption === "custom"
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <Calendar className="w-5 h-5 text-green-600" />
                          <div>
                            <p className="font-medium">Schedule</p>
                            <p className="text-xs text-gray-500">Choose a specific date and time</p>
                          </div>
                        </button>
                      </div>

                      {scheduleOption === "custom" && (
                        <div className="mb-4">
                          <input
                            type="datetime-local"
                            value={customDateTime}
                            onChange={(e) => setCustomDateTime(e.target.value)}
                            min={new Date().toISOString().slice(0, 16)}
                            className="w-full p-3 border rounded-lg"
                          />
                        </div>
                      )}

                      {/* Publish Button */}
                      <Button
                        size="lg"
                        className="w-full h-14 text-lg font-semibold"
                        onClick={handlePublish}
                        disabled={
                          isPublishing ||
                          includedPlatforms.length === 0 ||
                          (scheduleOption === "custom" && !customDateTime)
                        }
                      >
                        {isPublishing ? (
                          <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            {scheduleOption === "now" ? "Publishing..." : "Scheduling..."}
                          </>
                        ) : (
                          <>
                            <Send className="w-5 h-5 mr-2" />
                            {scheduleOption === "now"
                              ? "Publish Now"
                              : scheduleOption === "best"
                              ? "Schedule for Best Time"
                              : "Schedule Post"}
                          </>
                        )}
                      </Button>

                      <p className="text-sm text-center text-gray-500 mt-3">
                        Publishing to {includedPlatforms.length} platform{includedPlatforms.length !== 1 ? "s" : ""}
                      </p>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* No Connected Accounts Notice */}
            {!hasConnectedAccounts && (
              <Card className="border border-amber-200 bg-amber-50/50">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Send className="w-5 h-5 text-amber-600" />
                    <span className="text-lg font-semibold text-amber-800">Auto-Publish</span>
                  </div>
                  <p className="text-sm text-amber-700 mb-4">
                    Connect your social accounts to enable automatic publishing. For now, use the copy buttons above to manually post your content.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push("/settings/accounts")}
                  >
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Connect Accounts
                  </Button>
                </CardContent>
              </Card>
            )}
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
