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
      // Reset tone to brand default or broadly appealing
      setSelectedTone(brandTone || DEFAULT_TONE);
      setShowPreviewDialog(true);
    },
    [brandTone]
  );

  const handleGenerate = async () => {
    if (!selectedFile) return;

    // Must select at least one platform
    if (!includeInstagram && !includeFacebook && !includeTiktok && !includeLinkedin && !includeWhatsapp) {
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

  const selectedPlatformCount = [includeInstagram, includeFacebook, includeTiktok, includeLinkedin, includeWhatsapp].filter(Boolean).length;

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
                    {(post.thumbnailUrl || post.mediaUrl) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.thumbnailUrl || post.mediaUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // If thumbnail fails, try full image; if that fails, hide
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
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => router.push(`/post/${post.id}`)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      {getStatusBadge(post.status)}
                      {post.brandProfile && (
                        <Badge variant="outline" className="text-slate-600 border-slate-300">
                          <Building2 className="w-3 h-3 mr-1" />
                          {post.brandProfile.name || post.brandProfile.businessName}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {getPlatformList(post)} • {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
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
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg">Generate Social Posts</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Choose platforms and AI will create optimized posts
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
              <p className="text-sm font-medium text-slate-700">Platforms</p>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                    includeInstagram
                      ? "border-pink-500 bg-pink-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => setIncludeInstagram(!includeInstagram)}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    includeInstagram ? "bg-gradient-to-br from-purple-500 to-pink-500" : "bg-slate-200"
                  }`}>
                    <Instagram className={`w-3.5 h-3.5 ${includeInstagram ? "text-white" : "text-slate-500"}`} />
                  </div>
                  <span className={`text-[10px] font-medium ${includeInstagram ? "text-pink-700" : "text-slate-500"}`}>
                    Insta
                  </span>
                </button>

                <button
                  type="button"
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                    includeFacebook
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => setIncludeFacebook(!includeFacebook)}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    includeFacebook ? "bg-blue-600" : "bg-slate-200"
                  }`}>
                    <Facebook className={`w-3.5 h-3.5 ${includeFacebook ? "text-white" : "text-slate-500"}`} />
                  </div>
                  <span className={`text-[10px] font-medium ${includeFacebook ? "text-blue-700" : "text-slate-500"}`}>
                    Facebook
                  </span>
                </button>

                <button
                  type="button"
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                    includeTiktok
                      ? "border-slate-900 bg-slate-100"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => setIncludeTiktok(!includeTiktok)}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    includeTiktok ? "bg-black" : "bg-slate-200"
                  }`}>
                    <TikTokIcon className={`w-3.5 h-3.5 ${includeTiktok ? "text-white" : "text-slate-500"}`} />
                  </div>
                  <span className={`text-[10px] font-medium ${includeTiktok ? "text-slate-900" : "text-slate-500"}`}>
                    TikTok
                  </span>
                </button>

                <button
                  type="button"
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                    includeLinkedin
                      ? "border-blue-700 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => setIncludeLinkedin(!includeLinkedin)}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    includeLinkedin ? "bg-blue-700" : "bg-slate-200"
                  }`}>
                    <Linkedin className={`w-3.5 h-3.5 ${includeLinkedin ? "text-white" : "text-slate-500"}`} />
                  </div>
                  <span className={`text-[10px] font-medium ${includeLinkedin ? "text-blue-700" : "text-slate-500"}`}>
                    LinkedIn
                  </span>
                </button>

                <button
                  type="button"
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                    includeWhatsapp
                      ? "border-green-600 bg-green-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                  onClick={() => setIncludeWhatsapp(!includeWhatsapp)}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    includeWhatsapp ? "bg-green-600" : "bg-slate-200"
                  }`}>
                    <MessageCircle className={`w-3.5 h-3.5 ${includeWhatsapp ? "text-white" : "text-slate-500"}`} />
                  </div>
                  <span className={`text-[10px] font-medium ${includeWhatsapp ? "text-green-700" : "text-slate-500"}`}>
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-500 text-center sm:text-left">
                Est. <span className="font-semibold text-slate-700">${estimatedCost.displayed.toFixed(2)}</span>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleClosePreview}
                  disabled={isUploading}
                  className="flex-1 sm:flex-none"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={isUploading || selectedPlatformCount === 0}
                  className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700"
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
