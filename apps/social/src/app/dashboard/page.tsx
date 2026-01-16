"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import heic2any from "heic2any";
import imageCompression from "browser-image-compression";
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
  Loader2,
  Sparkles,
  Instagram,
  Facebook,
  Linkedin,
  MessageCircle,
  Trash2,
  Copy,
  Building2,
} from "lucide-react";
import { calculatePostCost } from "@/lib/pricing";
import { TONE_OPTIONS, DEFAULT_TONE, ToneId } from "@/lib/tones";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

interface BrandProfile {
  id: string;
  name: string;
  businessName: string | null;
  isDefault: boolean;
  primaryTone: string | null;
}

interface Post {
  id: string;
  mediaUrl: string;
  thumbnailUrl?: string | null;
  status: string;
  createdAt: string;
  instagramIncluded: boolean;
  facebookIncluded: boolean;
  tiktokIncluded: boolean;
  linkedinIncluded: boolean;
  whatsappIncluded: boolean;
  brandProfile?: {
    id: string;
    name: string;
    businessName: string | null;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "compressing" | "uploading" | "processing">("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [userContext, setUserContext] = useState("");
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);

  // Platform selection
  const [includeInstagram, setIncludeInstagram] = useState(true);
  const [includeFacebook, setIncludeFacebook] = useState(true);
  const [includeTiktok, setIncludeTiktok] = useState(true);
  const [includeLinkedin, setIncludeLinkedin] = useState(true);
  const [includeWhatsapp, setIncludeWhatsapp] = useState(true);
  const [includeX, setIncludeX] = useState(true);
  const [includeBluesky, setIncludeBluesky] = useState(true);
  const [includeThreads, setIncludeThreads] = useState(true);

  // Tone selection
  const [selectedTone, setSelectedTone] = useState<ToneId>(DEFAULT_TONE);
  const [brandTone, setBrandTone] = useState<ToneId | null>(null);

  // Brand profile selection
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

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
    fetchProfiles();
  }, []);

  // Poll for status updates when any post is processing
  useEffect(() => {
    const hasProcessing = recentPosts.some((p) => p.status === "processing");
    if (!hasProcessing) return;

    const interval = setInterval(() => {
      fetchRecentPosts();
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [recentPosts]);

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

  const fetchProfiles = async () => {
    try {
      const response = await fetch("/api/brand");
      if (response.ok) {
        const data = await response.json();
        const profilesList = data.profiles || [];
        setProfiles(profilesList);

        // Select default profile
        if (profilesList.length > 0) {
          const defaultProfile = profilesList.find((p: BrandProfile) => p.isDefault) || profilesList[0];
          setSelectedProfileId(defaultProfile.id);

          // Set tone from default profile
          if (defaultProfile.primaryTone && TONE_OPTIONS.some(t => t.id === defaultProfile.primaryTone)) {
            setBrandTone(defaultProfile.primaryTone as ToneId);
            setSelectedTone(defaultProfile.primaryTone as ToneId);
          }
        }
      }
    } catch {
      // Silently fail - use default tone
    }
  };

  // Update tone when profile selection changes
  useEffect(() => {
    if (selectedProfileId) {
      const profile = profiles.find(p => p.id === selectedProfileId);
      if (profile?.primaryTone && TONE_OPTIONS.some(t => t.id === profile.primaryTone)) {
        setSelectedTone(profile.primaryTone as ToneId);
      }
    }
  }, [selectedProfileId, profiles]);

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
      setIncludeLinkedin(true);
      setIncludeWhatsapp(true);
      setIncludeX(true);
      setIncludeBluesky(true);
      setIncludeThreads(true);
      // Reset tone to brand default or broadly appealing
      setSelectedTone(brandTone || DEFAULT_TONE);
      setShowPreviewDialog(true);
    },
    [brandTone]
  );

  const handleGenerate = async () => {
    if (!selectedFile) return;

    // Must select at least one platform
    if (!includeInstagram && !includeFacebook && !includeTiktok && !includeLinkedin && !includeWhatsapp && !includeX && !includeBluesky && !includeThreads) {
      toast.error("Please select at least one platform");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus("compressing");

    try {
      let fileToUpload = selectedFile;

      // Compress image if it's an image file
      if (selectedFile.type.startsWith("image/") && !selectedFile.type.includes("gif")) {
        try {
          const options = {
            maxSizeMB: 1, // Max 1MB
            maxWidthOrHeight: 2048, // Max dimension
            useWebWorker: true,
            onProgress: (progress: number) => {
              setUploadProgress(Math.round(progress * 0.3)); // Compression is 30% of total
            },
          };
          fileToUpload = await imageCompression(selectedFile, options);
          const sizeBefore = (selectedFile.size / 1024 / 1024).toFixed(2);
          const sizeAfter = (fileToUpload.size / 1024 / 1024).toFixed(2);
          if (parseFloat(sizeBefore) > parseFloat(sizeAfter)) {
            console.log(`Compressed image from ${sizeBefore}MB to ${sizeAfter}MB`);
          }
        } catch (compressionError) {
          console.warn("Image compression failed, using original:", compressionError);
          // Continue with original file if compression fails
        }
      }

      setUploadStatus("uploading");
      setUploadProgress(30);

      const formData = new FormData();
      formData.append("file", fileToUpload);
      if (userContext.trim()) {
        formData.append("context", userContext.trim());
      }
      // Send platform selections
      formData.append("instagram", includeInstagram.toString());
      formData.append("facebook", includeFacebook.toString());
      formData.append("tiktok", includeTiktok.toString());
      formData.append("linkedin", includeLinkedin.toString());
      formData.append("whatsapp", includeWhatsapp.toString());
      formData.append("x", includeX.toString());
      formData.append("bluesky", includeBluesky.toString());
      formData.append("threads", includeThreads.toString());
      // Send selected tone
      formData.append("tone", selectedTone);
      // Send selected brand profile
      if (selectedProfileId) {
        formData.append("brandProfileId", selectedProfileId);
      }

      // Use XMLHttpRequest for progress tracking
      const response = await new Promise<{ postId: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            // Upload progress is 30-90% of total
            const uploadPercent = (event.loaded / event.total) * 60;
            setUploadProgress(30 + Math.round(uploadPercent));
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error("Invalid response"));
            }
          } else {
            try {
              const error = JSON.parse(xhr.responseText);
              reject(new Error(error.error || "Upload failed"));
            } catch {
              reject(new Error("Upload failed"));
            }
          }
        });

        xhr.addEventListener("error", () => reject(new Error("Network error")));
        xhr.addEventListener("abort", () => reject(new Error("Upload cancelled")));

        xhr.open("POST", "/api/upload");
        xhr.send(formData);
      });

      setUploadStatus("processing");
      setUploadProgress(95);

      toast.success("Generating your posts...");
      setShowPreviewDialog(false);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      setUserContext("");
      setUploadProgress(100);
      router.push(`/dashboard/queue?processing=${response.postId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
      setUploadStatus("idle");
      setUploadProgress(0);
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
          <Badge variant="outline" className="text-blue-600 border-blue-300">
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
    if (post.linkedinIncluded) platforms.push("LinkedIn");
    if (post.whatsappIncluded) platforms.push("WhatsApp");
    return platforms.join(", ") || "No platforms";
  };

  const selectedPlatformCount = [includeInstagram, includeFacebook, includeTiktok, includeLinkedin, includeWhatsapp, includeX, includeBluesky, includeThreads].filter(Boolean).length;

  return (
    <div className="space-y-8">
      {/* Upload Zone */}
      <Card>
        <CardContent className="p-0">
          <div
            {...getRootProps()}
            className={`
              p-8 text-center cursor-pointer transition-all
              ${isDragActive ? "bg-blue-50" : "hover:bg-slate-50"}
              ${isUploading || isConverting ? "cursor-not-allowed" : ""}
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
                <p className="text-lg font-medium text-slate-700">
                  Upload a photo or video to get started
                </p>
                <p className="hidden md:block text-slate-500">
                  Drop a file here or click to browse
                </p>
                <p className="md:hidden text-slate-500">Tap to browse</p>
                <p className="text-sm text-slate-400">
                  JPG, PNG, MP4, MOV up to 60 seconds
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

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
            <div className="space-y-3">
              {recentPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex gap-3 p-3 border rounded-lg hover:bg-gray-50 group cursor-pointer"
                  onClick={() => router.push(`/post/${post.id}`)}
                >
                  {/* Thumbnail */}
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-200 rounded-lg flex-shrink-0 overflow-hidden">
                    {(post.thumbnailUrl || post.mediaUrl) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.thumbnailUrl || post.mediaUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          if (img.src === post.thumbnailUrl && post.mediaUrl) {
                            img.src = post.mediaUrl;
                          } else {
                            img.style.display = "none";
                          }
                        }}
                      />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    {/* Status and brand badges */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {getStatusBadge(post.status)}
                      {post.brandProfile && (
                        <Badge variant="outline" className="text-slate-600 border-slate-300 text-xs">
                          <Building2 className="w-3 h-3 mr-1" />
                          <span className="truncate max-w-[80px]">
                            {post.brandProfile.name || post.brandProfile.businessName}
                          </span>
                        </Badge>
                      )}
                    </div>
                    {/* Platforms and date */}
                    <p className="text-xs sm:text-sm text-gray-500 mt-1 truncate">
                      {getPlatformList(post)} • {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant={post.status === "processing" ? "outline" : "default"}
                      size="sm"
                      className={`text-xs sm:text-sm px-2 sm:px-3 ${post.status === "processing" ? "text-gray-400" : ""}`}
                      onClick={() => post.status !== "processing" && router.push(`/post/${post.id}`)}
                      disabled={post.status === "processing"}
                    >
                      View
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1 sm:p-2"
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

      {/* Quick Stats */}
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

      {/* Upload Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={(open) => !open && handleClosePreview()}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-lg mx-auto max-h-[90vh] overflow-y-auto rounded-xl p-4 sm:p-6">
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="text-lg text-left">Generate Social Posts</DialogTitle>
            <DialogDescription className="text-sm text-slate-500 text-left">
              Choose which platforms you want posts for
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 mt-4">
            {/* Media Preview */}
            {previewUrl && selectedFile && (
              <div className="relative w-full aspect-video overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center">
                {selectedFile.type.startsWith("video/") ? (
                  <video
                    src={previewUrl}
                    className="w-full h-full object-cover"
                    controls
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Upload preview"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            )}

            {/* Brand Profile Selector */}
            {profiles.length > 1 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Brand Profile</p>
                <Select value={selectedProfileId || ""} onValueChange={setSelectedProfileId}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Select profile">
                      {selectedProfileId && (
                        <span className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400" />
                          {profiles.find(p => p.id === selectedProfileId)?.name ||
                           profiles.find(p => p.id === selectedProfileId)?.businessName ||
                           "Select profile"}
                        </span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        <span className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400" />
                          {profile.name || profile.businessName || "Unnamed Profile"}
                          {profile.isDefault && (
                            <Badge variant="secondary" className="text-xs ml-2">Default</Badge>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Platform Selection */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700 text-left">Platforms</p>
              <div className="grid grid-cols-4 gap-2">
                {/* Instagram */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeInstagram(!includeInstagram)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                      <Instagram className="w-5 h-5 text-white" />
                    </div>
                    {includeInstagram && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeInstagram ? "text-slate-900" : "text-slate-400"}`}>
                    Instagram
                  </span>
                </button>

                {/* Facebook */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeFacebook(!includeFacebook)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                      <Facebook className="w-5 h-5 text-white" />
                    </div>
                    {includeFacebook && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeFacebook ? "text-slate-900" : "text-slate-400"}`}>
                    Facebook
                  </span>
                </button>

                {/* TikTok */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeTiktok(!includeTiktok)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                      <TikTokIcon className="w-5 h-5 text-white" />
                    </div>
                    {includeTiktok && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeTiktok ? "text-slate-900" : "text-slate-400"}`}>
                    TikTok
                  </span>
                </button>

                {/* LinkedIn */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeLinkedin(!includeLinkedin)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center">
                      <Linkedin className="w-5 h-5 text-white" />
                    </div>
                    {includeLinkedin && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeLinkedin ? "text-slate-900" : "text-slate-400"}`}>
                    LinkedIn
                  </span>
                </button>

                {/* X (Twitter) */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeX(!includeX)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </div>
                    {includeX && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeX ? "text-slate-900" : "text-slate-400"}`}>
                    X
                  </span>
                </button>

                {/* Bluesky */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeBluesky(!includeBluesky)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" />
                      </svg>
                    </div>
                    {includeBluesky && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeBluesky ? "text-slate-900" : "text-slate-400"}`}>
                    Bluesky
                  </span>
                </button>

                {/* Threads */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeThreads(!includeThreads)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.59 12c.025 3.086.718 5.496 2.057 7.164 1.432 1.781 3.632 2.695 6.54 2.717 1.986-.013 3.758-.463 5.268-1.339 1.434-.83 2.476-1.972 3.098-3.394.513-1.176.764-2.574.764-4.148h2.119c0 1.851-.313 3.533-.931 4.994-.812 1.92-2.143 3.465-3.957 4.592-1.811 1.127-4.005 1.702-6.52 1.714h-.038z" />
                        <path d="M16.392 12.876c-.082-2.21-.96-3.894-2.543-4.87-1.357-.837-3.14-1.254-5.305-1.24l-.026 2.12c1.757-.012 3.142.294 4.117.91.85.536 1.41 1.467 1.672 2.773-.78-.376-1.678-.587-2.682-.632-1.486-.065-2.771.333-3.828 1.185-1.108.895-1.678 2.108-1.693 3.607.015 1.557.618 2.816 1.793 3.742 1.068.843 2.42 1.263 4.02 1.248 1.942-.018 3.493-.73 4.614-2.117 1.024-1.267 1.545-2.98 1.549-5.093v-.355l-.018-.073c-.011-.043-.017-.069-.02-.079l-.005-.018-.033-.152c-.091-.35-.177-.655-.312-.934zm-3.59 5.104c-1.118.011-1.996-.23-2.614-.717-.56-.44-.847-1.032-.856-1.76.01-.802.314-1.4.9-1.779.643-.415 1.459-.61 2.43-.58.952.036 1.77.26 2.435.665-.019 1.46-.324 2.553-.91 3.253-.64.768-1.5 1.16-2.558 1.177l.173-.26z" />
                      </svg>
                    </div>
                    {includeThreads && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeThreads ? "text-slate-900" : "text-slate-400"}`}>
                    Threads
                  </span>
                </button>

                {/* WhatsApp */}
                <button
                  type="button"
                  className="relative flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  onClick={() => setIncludeWhatsapp(!includeWhatsapp)}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                      <MessageCircle className="w-5 h-5 text-white" />
                    </div>
                    {includeWhatsapp && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${includeWhatsapp ? "text-slate-900" : "text-slate-400"}`}>
                    WhatsApp
                  </span>
                </button>
              </div>
            </div>

            {/* Tone Selector */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Tone</p>
              <Select value={selectedTone} onValueChange={(v) => setSelectedTone(v as ToneId)}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select tone" />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((tone) => (
                    <SelectItem key={tone.id} value={tone.id}>
                      <span className="font-medium">{tone.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Context Input */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">
                Context <span className="text-slate-400 font-normal">(optional)</span>
              </p>
              <Textarea
                placeholder="e.g., mention our weekend sale, new location..."
                value={userContext}
                onChange={(e) => setUserContext(e.target.value)}
                rows={2}
                className="resize-none text-sm"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col gap-3 pt-4 border-t mt-4">
            {/* Upload Progress */}
            {isUploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 font-medium">
                    {uploadStatus === "compressing" && "Compressing image..."}
                    {uploadStatus === "uploading" && "Uploading..."}
                    {uploadStatus === "processing" && "Processing..."}
                  </span>
                  <span className="text-slate-500">{uploadProgress}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Estimated cost - right aligned */}
            <p className="text-sm text-slate-500 text-right">
              Estimated cost: <span className="font-semibold text-slate-700">${estimatedCost.displayed.toFixed(2)}</span>
            </p>

            {/* Buttons */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleClosePreview}
                disabled={isUploading}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={isUploading || selectedPlatformCount === 0}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {uploadStatus === "compressing" ? "Compressing..." :
                     uploadStatus === "uploading" ? "Uploading..." : "Processing..."}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate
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
