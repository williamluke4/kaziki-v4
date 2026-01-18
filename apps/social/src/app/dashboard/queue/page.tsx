"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Send,
  Loader2,
  Eye,
  Trash2,
  Instagram,
  Facebook,
  Linkedin,
  Building2,
} from "lucide-react";

interface BrandProfile {
  id: string;
  name: string;
  businessName: string | null;
  isDefault: boolean;
}

interface Post {
  id: string;
  mediaUrl: string;
  thumbnailUrl?: string | null;
  mediaType: string;
  status: string;
  instagramIncluded: boolean;
  facebookIncluded: boolean;
  tiktokIncluded: boolean;
  linkedinIncluded: boolean;
  whatsappIncluded: boolean;
  instagramCaption?: string | null;
  facebookCaption?: string | null;
  tiktokCaption?: string | null;
  linkedinCaption?: string | null;
  scheduledFor?: string;
  createdAt: string;
  publishedAt?: string;
  brandProfile?: {
    id: string;
    name: string;
    businessName: string | null;
  };
}

// Format relative time
const formatRelativeTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// Get the first available caption
const getPostCaption = (post: Post): string | null => {
  return post.instagramCaption || post.facebookCaption || post.tiktokCaption || post.linkedinCaption || null;
};

const statusConfig = {
  processing: {
    label: "Processing",
    color: "text-blue-600 dark:text-blue-400 border-blue-300 bg-blue-50",
    icon: Loader2,
  },
  pending: {
    label: "Ready to Review",
    color: "text-blue-600 dark:text-blue-400 border-blue-300 bg-blue-50",
    icon: Clock,
  },
  scheduled: {
    label: "Scheduled",
    color: "text-blue-600 dark:text-blue-400 border-blue-300 bg-blue-50",
    icon: Clock,
  },
  publishing: {
    label: "Publishing",
    color: "text-purple-600 dark:text-purple-400 border-purple-300 bg-purple-50",
    icon: Send,
  },
  published: {
    label: "Published",
    color: "text-green-600 dark:text-green-400 border-green-300 bg-green-50",
    icon: CheckCircle,
  },
  failed: {
    label: "Failed",
    color: "text-red-600 dark:text-red-400 border-red-300 bg-red-50",
    icon: AlertCircle,
  },
};

export default function QueuePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const processingId = searchParams.get("processing");
  const [isLoading, setIsLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);
  const [filter, setFilter] = useState("all");
  const [profileFilter, setProfileFilter] = useState<string>("all");

  useEffect(() => {
    fetchPosts();
    fetchProfiles();
  }, []);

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

  // Poll for processing status updates
  useEffect(() => {
    if (processingId) {
      const interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/posts/${processingId}`);
          const data = await res.json();
          if (data.status !== "processing") {
            // Show success notification
            toast.success("Your post is ready!", {
              description: "Tap to review and publish",
              action: {
                label: "View",
                onClick: () => router.push(`/post/${processingId}`),
              },
            });
            // Clear processing param and refresh
            router.replace("/dashboard/queue");
            fetchPosts();
          }
        } catch {
          // Silently fail
        }
      }, 10000); // Poll every 10 seconds

      return () => clearInterval(interval);
    }
  }, [processingId, router]);

  const fetchPosts = async () => {
    try {
      const response = await fetch("/api/posts");
      if (response.ok) {
        const data = await response.json();
        setPosts(data);
      }
    } catch {
      toast.error("Failed to load posts");
    } finally {
      setIsLoading(false);
    }
  };

  const deletePost = async (postId: string) => {
    try {
      await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      setPosts(posts.filter((p) => p.id !== postId));
      toast.success("Post deleted");
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const filteredPosts = posts.filter((post) => {
    // Status filter
    if (filter !== "all" && post.status !== filter) return false;
    // Profile filter
    if (profileFilter !== "all" && post.brandProfile?.id !== profileFilter) return false;
    return true;
  });

  const TikTokIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Post Queue</h1>
          <p className="text-muted-foreground">Manage your pending and published posts</p>
        </div>
        {profiles.length > 1 && (
          <Select value={profileFilter} onValueChange={setProfileFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="All Profiles">
                {profileFilter === "all" ? (
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    All Profiles
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    {profiles.find(p => p.id === profileFilter)?.name ||
                     profiles.find(p => p.id === profileFilter)?.businessName}
                  </span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  All Profiles
                </span>
              </SelectItem>
              {profiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id}>
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    {profile.name || profile.businessName || "Unnamed Profile"}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="all">
            All ({posts.length})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending ({posts.filter((p) => p.status === "pending").length})
          </TabsTrigger>
          <TabsTrigger value="scheduled">
            Scheduled ({posts.filter((p) => p.status === "scheduled").length})
          </TabsTrigger>
          <TabsTrigger value="published">
            Published ({posts.filter((p) => p.status === "published").length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {filteredPosts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No posts found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => {
            const statusInfo = statusConfig[post.status as keyof typeof statusConfig];
            const Icon = statusInfo?.icon || Clock;
            const caption = getPostCaption(post);

            return (
              <Card
                key={post.id}
                className="overflow-hidden group hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => router.push(`/post/${post.id}`)}
              >
                {/* Image with overlay */}
                <div className="aspect-square relative bg-muted overflow-hidden">
                  {post.mediaType === "image" ? (
                    <Image
                      src={post.mediaUrl}
                      alt="Post"
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      priority={false}
                    />
                  ) : (
                    <video
                      src={post.mediaUrl}
                      className="w-full h-full object-cover"
                      poster={post.thumbnailUrl || undefined}
                    />
                  )}
                  {/* Gradient overlay at bottom */}
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
                  {/* Status badge */}
                  <div className="absolute top-3 left-3">
                    <Badge className={`${statusInfo?.color} shadow-sm`}>
                      <Icon className={`w-3 h-3 mr-1 ${post.status === "processing" ? "animate-spin" : ""}`} />
                      {statusInfo?.label}
                    </Badge>
                  </div>
                  {/* Platform icons on image */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                    {post.instagramIncluded && (
                      <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center">
                        <Instagram className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                      </div>
                    )}
                    {post.facebookIncluded && (
                      <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center">
                        <Facebook className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      </div>
                    )}
                    {post.tiktokIncluded && (
                      <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center">
                        <TikTokIcon />
                      </div>
                    )}
                    {post.linkedinIncluded && (
                      <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center">
                        <Linkedin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                      </div>
                    )}
                    {post.whatsappIncluded && (
                      <div className="w-6 h-6 rounded-full bg-white/90 dark:bg-gray-900/90 flex items-center justify-center">
                        <svg className="w-3.5 h-3.5 text-green-500 dark:text-green-400" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  {/* Time on image */}
                  <div className="absolute bottom-3 right-3">
                    <span className="text-xs text-white/90 font-medium">
                      {formatRelativeTime(post.publishedAt || post.createdAt)}
                    </span>
                  </div>
                </div>

                <CardContent className="p-3">
                  {/* Badges row */}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {/* Brand badge */}
                    {post.brandProfile && (
                      <Badge variant="outline" className="text-xs font-normal">
                        <Building2 className="w-3 h-3 mr-1" />
                        {post.brandProfile.name || post.brandProfile.businessName}
                      </Badge>
                    )}
                    {/* Post type badge */}
                    <Badge variant="secondary" className="text-xs font-normal capitalize">
                      {post.mediaType === "video" ? "📹 Video" : "📷 Image"}
                    </Badge>
                  </div>

                  {/* Caption preview */}
                  {caption ? (
                    <p className="text-sm text-foreground line-clamp-2 mb-2">{caption}</p>
                  ) : (
                    <div className="mb-2">
                      <p className="text-sm text-muted-foreground">
                        {post.status === "processing" ? "Generating caption..." : "No caption"}
                      </p>
                      {post.status === "processing" && (
                        <p className="text-xs text-muted-foreground mt-1">This may take 1-2 minutes</p>
                      )}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant={post.status === "processing" ? "outline" : "default"}
                      size="sm"
                      className={`flex-1 ${post.status === "processing" ? "text-muted-foreground cursor-not-allowed" : ""}`}
                      onClick={() => post.status !== "processing" && router.push(`/post/${post.id}`)}
                      disabled={post.status === "processing"}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      {post.status === "pending" ? "Review" : "View"}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 dark:text-red-400 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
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
                          <AlertDialogAction onClick={() => deletePost(post.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
