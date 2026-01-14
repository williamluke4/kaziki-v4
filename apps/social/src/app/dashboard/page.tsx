"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import heic2any from "heic2any";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Upload,
  Image as ImageIcon,
  Video,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageCircle,
  Loader2,
  Sparkles,
  Instagram,
  Facebook,
  Trash2,
  Copy,
} from "lucide-react";
import { calculatePostCost } from "@/lib/pricing";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

// Tone options for post generation
const TONE_OPTIONS = [
  { value: "warm_authority", label: "Warm Authority", desc: "Confident, approachable expert" },
  { value: "playful_energy", label: "Playful Energy", desc: "Fun, energetic, youthful" },
  { value: "quiet_luxury", label: "Quiet Luxury", desc: "Understated elegance" },
  { value: "understated_modest", label: "Understated & Modest", desc: "Humble, genuine, no-hype" },
  { value: "broadly_appealing", label: "Broadly Appealing", desc: "Friendly and universal" },
];

interface Post {
  id: string;
  mediaUrl: string;
  status: string;
  createdAt: string;
  instagramIncluded: boolean;
  facebookIncluded: boolean;
  tiktokIncluded: boolean;
}

export default function DashboardPage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [userContext, setUserContext] = useState("");
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);

  // Platform selection
  const [includeInstagram, setIncludeInstagram] = useState(true);
  const [includeFacebook, setIncludeFacebook] = useState(true);
  const [includeTiktok, setIncludeTiktok] = useState(true);

  // Tone selection
  const [selectedTone, setSelectedTone] = useState("broadly_appealing");
  const [brandTone, setBrandTone] = useState<string | null>(null);

  // Video duration for cost calculation
  const [videoDuration, setVideoDuration] = useState<number>(0);

  // Connected accounts check
  const [hasConnectedAccounts, setHasConnectedAccounts] = useState(false);

  // Real posts from API
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);

  useEffect(() => {
    fetchRecentPosts();
    checkConnectedAccounts();
    fetchBrandTone();
  }, []);

  // Calculate estimated cost based on media type and video duration
  const estimatedCost = useMemo(() => {
    if (!selectedFile) return { actual: 0, displayed: 0 };
    const isVideo = selectedFile.type.startsWith("video/");
    return calculatePostCost(isVideo ? "video" : "image", videoDuration);
  }, [selectedFile, videoDuration]);

  // Get video duration when file is selected
  useEffect(() => {
    if (selectedFile?.type.startsWith("video/") && previewUrl) {
      const video = document.createElement("video");
      video.src = previewUrl;
      video.onloadedmetadata = () => {
        setVideoDuration(video.duration);
      };
    } else {
      setVideoDuration(0);
    }
  }, [selectedFile, previewUrl]);

  const fetchBrandTone = async () => {
    try {
      const response = await fetch("/api/brand");
      if (response.ok) {
        const data = await response.json();
        if (data?.primaryTone) {
          setBrandTone(data.primaryTone);
          setSelectedTone(data.primaryTone);
        }
      }
    } catch {
      // Silently fail - use default tone
    }
  };

  const fetchRecentPosts = async () => {
    try {
      const response = await fetch("/api/posts?limit=5");
      if (response.ok) {
        const posts = await response.json();
        setRecentPosts(posts);
      }
    } catch (error) {
      console.error("Failed to fetch posts:", error);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const checkConnectedAccounts = async () => {
    try {
      const response = await fetch("/api/accounts");
      if (response.ok) {
        const accounts = await response.json();
        setHasConnectedAccounts(accounts.length > 0);
      }
    } catch {
      // Silently fail
    }
  };

  const [isConverting, setIsConverting] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      let file = acceptedFiles[0];
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        toast.error("Please upload an image or video file");
        return;
      }

      // Convert HEIC/HEIF to JPEG automatically (common on iPhones)
      const isHeic = file.type === "image/heic" || file.type === "image/heif" ||
          file.name.toLowerCase().endsWith(".heic") || file.name.toLowerCase().endsWith(".heif");

      if (isHeic) {
        try {
          setIsConverting(true);
          toast.info("Converting image format...");
          const convertedBlob = await heic2any({
            blob: file,
            toType: "image/jpeg",
            quality: 0.9,
          });
          // heic2any can return an array for multi-image HEIC, take first
          const blob = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
          const newFileName = file.name.replace(/\.heic$/i, ".jpg").replace(/\.heif$/i, ".jpg");
          file = new File([blob], newFileName, { type: "image/jpeg" });
          toast.success("Image converted successfully");
        } catch (error) {
          console.error("HEIC conversion failed:", error);
          toast.error("Failed to convert image. Please try a JPG or PNG file.");
          return;
        } finally {
          setIsConverting(false);
        }
      }

      // Check video duration (client-side rough check)
      if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.preload = "metadata";
        video.src = URL.createObjectURL(file);

        const durationOk = await new Promise<boolean>((resolve) => {
          video.onloadedmetadata = () => {
            if (video.duration > 60) {
              URL.revokeObjectURL(video.src);
              toast.error("Videos must be 60 seconds or less");
              resolve(false);
            } else {
              resolve(true);
            }
          };
        });

        if (!durationOk) return;
      }

      // Show preview dialog instead of immediate upload
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setUserContext("");
      // Reset platform selections
      setIncludeInstagram(true);
      setIncludeFacebook(true);
      setIncludeTiktok(true);
      // Reset tone to brand default or broadly appealing
      setSelectedTone(brandTone || "broadly_appealing");
      setShowPreviewDialog(true);
    },
    [brandTone]
  );

  const handleGenerate = async () => {
    if (!selectedFile) return;

    // Must select at least one platform
    if (!includeInstagram && !includeFacebook && !includeTiktok) {
      toast.error("Please select at least one platform");
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (userContext.trim()) {
        formData.append("context", userContext.trim());
      }
      // Send platform selections
      formData.append("instagram", includeInstagram.toString());
      formData.append("facebook", includeFacebook.toString());
      formData.append("tiktok", includeTiktok.toString());
      // Send selected tone
      formData.append("tone", selectedTone);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Upload failed");
      }

      const data = await response.json();
      toast.success("Generating your posts...");
      setShowPreviewDialog(false);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      setUserContext("");
      router.push(`/post/${data.postId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleClosePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setUserContext("");
    setShowPreviewDialog(false);
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      setRecentPosts(recentPosts.filter((p) => p.id !== postId));
      toast.success("Post deleted");
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const copyWhatsAppNumber = () => {
    navigator.clipboard.writeText("+1 415 523 8886");
    toast.success("Number copied!");
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif"],
      "video/*": [".mp4", ".mov", ".avi", ".webm"],
    },
    maxFiles: 1,
    disabled: isUploading || isConverting,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "processing":
        return (
          <Badge variant="outline" className="text-blue-600 border-blue-300">
            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case "ready":
      case "pending":
        return (
          <Badge variant="outline" className="text-amber-600 border-amber-300">
            <Clock className="w-3 h-3 mr-1" />
            Ready to Review
          </Badge>
        );
      case "published":
        return (
          <Badge variant="outline" className="text-green-600 border-green-300">
            <CheckCircle className="w-3 h-3 mr-1" />
            Published
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="outline" className="text-red-600 border-red-300">
            <AlertCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return null;
    }
  };

  const getPlatformList = (post: Post) => {
    const platforms = [];
    if (post.instagramIncluded) platforms.push("Instagram");
    if (post.facebookIncluded) platforms.push("Facebook");
    if (post.tiktokIncluded) platforms.push("TikTok");
    return platforms.join(", ") || "No platforms";
  };

  const selectedPlatformCount = [includeInstagram, includeFacebook, includeTiktok].filter(Boolean).length;

  return (
    <div className="space-y-8">
      {/* Upload Zone */}
      <Card>
        <CardContent className="p-0">
          <div
            {...getRootProps()}
            className={`
              p-8 text-center cursor-pointer transition-colors rounded-xl
              ${isDragActive ? "bg-blue-50" : "bg-slate-50 hover:bg-slate-100"}
              ${isUploading || isConverting ? "opacity-50 cursor-not-allowed" : ""}
            `}
          >
            <input {...getInputProps()} />
            {isConverting ? (
              <div className="space-y-4">
                <Loader2 className="w-12 h-12 mx-auto text-blue-600 animate-spin" />
                <p className="text-lg font-medium">Converting image...</p>
                <p className="text-gray-500 text-sm">This may take a moment</p>
              </div>
            ) : isUploading ? (
              <div className="space-y-4">
                <Loader2 className="w-12 h-12 mx-auto text-blue-600 animate-spin" />
                <p className="text-lg font-medium">Uploading...</p>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className="w-8 h-8 mx-auto text-slate-400" />
                <p className="hidden md:block text-slate-600">
                  Drop a photo or video here to create a post
                </p>
                <p className="md:hidden text-slate-600">Upload</p>
                <p className="text-sm text-slate-400">
                  JPG, PNG, MP4, MOV up to 60 seconds
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp & Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* WhatsApp Card */}
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <MessageCircle className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-green-800">WhatsApp</h3>
                <p className="text-sm text-green-700 mt-1">
                  You can use Kaziki Social through WhatsApp. Just send the photo to us,
                  and we&apos;ll reply with your posts and the option to post automatically.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="font-mono text-sm bg-white px-2 py-1 rounded">
                    +1 415 523 8886
                  </span>
                  <Button size="sm" variant="ghost" onClick={copyWhatsAppNumber}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats Card */}
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold">Quick Stats</h3>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <p className="text-2xl font-bold">{recentPosts.length}</p>
                <p className="text-xs text-slate-500">Recent posts</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {recentPosts.filter((p) => p.status === "published").length}
                </p>
                <p className="text-xs text-slate-500">Published</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Your latest posts and their status</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingPosts ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : recentPosts.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              No posts yet. Upload a photo to get started!
            </p>
          ) : (
            <div className="space-y-4">
              {recentPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center gap-4 p-3 border rounded-lg hover:bg-gray-50 group"
                >
                  <div
                    className="w-16 h-16 bg-gray-200 rounded-lg flex-shrink-0 overflow-hidden cursor-pointer"
                    onClick={() => router.push(`/post/${post.id}`)}
                  >
                    {post.mediaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.mediaUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    )}
                  </div>
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => router.push(`/post/${post.id}`)}
                  >
                    <div className="flex items-center gap-2">
                      {getStatusBadge(post.status)}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {getPlatformList(post)} • {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(`/post/${post.id}`)}
                    >
                      View
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete post?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete this post. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeletePost(post.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={(open) => !open && handleClosePreview()}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate Social Posts</DialogTitle>
            <DialogDescription>
              Choose your platforms and let AI create optimized posts for each
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Media Preview */}
            {previewUrl && selectedFile && (
              <div className="relative w-full max-h-48 overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center">
                {selectedFile.type.startsWith("video/") ? (
                  <video
                    src={previewUrl}
                    className="max-w-full max-h-48 object-contain"
                    controls
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Upload preview"
                    className="max-w-full max-h-48 object-contain"
                  />
                )}
              </div>
            )}

            {/* Platform Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Generate posts for:</Label>
              <div className="grid grid-cols-3 gap-3">
                <div
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    includeInstagram
                      ? "border-pink-500 bg-pink-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setIncludeInstagram(!includeInstagram)}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    includeInstagram ? "bg-gradient-to-br from-purple-500 to-pink-500" : "bg-gray-200"
                  }`}>
                    <Instagram className={`w-5 h-5 ${includeInstagram ? "text-white" : "text-gray-500"}`} />
                  </div>
                  <span className={`text-sm font-medium ${includeInstagram ? "text-pink-700" : "text-gray-500"}`}>
                    Instagram
                  </span>
                  <Checkbox
                    checked={includeInstagram}
                    onCheckedChange={(checked) => setIncludeInstagram(checked as boolean)}
                    className="sr-only"
                  />
                </div>

                <div
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    includeFacebook
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setIncludeFacebook(!includeFacebook)}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    includeFacebook ? "bg-blue-600" : "bg-gray-200"
                  }`}>
                    <Facebook className={`w-5 h-5 ${includeFacebook ? "text-white" : "text-gray-500"}`} />
                  </div>
                  <span className={`text-sm font-medium ${includeFacebook ? "text-blue-700" : "text-gray-500"}`}>
                    Facebook
                  </span>
                  <Checkbox
                    checked={includeFacebook}
                    onCheckedChange={(checked) => setIncludeFacebook(checked as boolean)}
                    className="sr-only"
                  />
                </div>

                <div
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    includeTiktok
                      ? "border-gray-900 bg-gray-100"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setIncludeTiktok(!includeTiktok)}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    includeTiktok ? "bg-black" : "bg-gray-200"
                  }`}>
                    <TikTokIcon className={`w-5 h-5 ${includeTiktok ? "text-white" : "text-gray-500"}`} />
                  </div>
                  <span className={`text-sm font-medium ${includeTiktok ? "text-gray-900" : "text-gray-500"}`}>
                    TikTok
                  </span>
                  <Checkbox
                    checked={includeTiktok}
                    onCheckedChange={(checked) => setIncludeTiktok(checked as boolean)}
                    className="sr-only"
                  />
                </div>
              </div>
            </div>

            {/* Tone Selector */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Tone for this post</Label>
              <Select value={selectedTone} onValueChange={setSelectedTone}>
                <SelectTrigger>
                  <SelectValue placeholder="Select tone" />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((tone) => (
                    <SelectItem key={tone.value} value={tone.value}>
                      <div className="flex flex-col">
                        <span className="font-medium">{tone.label}</span>
                        <span className="text-xs text-slate-500">{tone.desc}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500">
                {brandTone
                  ? "Default from your brand settings. Override for individual posts."
                  : "Set a default tone in your brand settings."}
              </p>
            </div>

            {/* Context Input */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Anything specific to mention? <span className="text-gray-400 font-normal">(optional)</span>
              </Label>
              <Textarea
                placeholder="e.g., We have a sale this weekend, mention our new location, announce the upcoming event on Saturday..."
                value={userContext}
                onChange={(e) => setUserContext(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>
          </div>

          {/* Footer with Cost Display */}
          <div className="flex items-center justify-between pt-4 border-t mt-4">
            <div>
              <p className="text-sm text-slate-600">
                Estimated cost: <span className="font-semibold">${estimatedCost.displayed.toFixed(2)}</span>
              </p>
              {selectedFile?.type.startsWith("video/") && videoDuration > 0 && (
                <p className="text-xs text-slate-400">
                  {Math.round(videoDuration)}s video
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClosePreview} disabled={isUploading}>
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={isUploading || selectedPlatformCount === 0}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate {selectedPlatformCount} Post{selectedPlatformCount !== 1 ? "s" : ""}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
