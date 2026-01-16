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
  MessageCircle,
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
  scheduledFor?: string;
  createdAt: string;
  publishedAt?: string;
  brandProfile?: {
    id: string;
    name: string;
    businessName: string | null;
  };
}

const statusConfig = {
  processing: {
    label: "Processing",
    color: "text-blue-600 border-blue-300 bg-blue-50",
    icon: Loader2,
  },
  pending: {
    label: "Ready to Review",
    color: "text-blue-600 border-blue-300 bg-blue-50",
    icon: Clock,
  },
  scheduled: {
    label: "Scheduled",
    color: "text-blue-600 border-blue-300 bg-blue-50",
    icon: Clock,
  },
  publishing: {
    label: "Publishing",
    color: "text-purple-600 border-purple-300 bg-purple-50",
    icon: Send,
  },
  published: {
    label: "Published",
    color: "text-green-600 border-green-300 bg-green-50",
    icon: CheckCircle,
  },
  failed: {
    label: "Failed",
    color: "text-red-600 border-red-300 bg-red-50",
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
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Post Queue</h1>
          <p className="text-gray-500">Manage your pending and published posts</p>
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
            <p className="text-gray-500">No posts found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => {
            const statusInfo = statusConfig[post.status as keyof typeof statusConfig];
            const Icon = statusInfo?.icon || Clock;

            return (
              <Card key={post.id} className="overflow-hidden">
                <div className="aspect-square relative bg-gray-100 -mt-px -mx-px">
                  {post.mediaType === "image" ? (
                    <Image
                      src={post.mediaUrl}
                      alt="Post"
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <video
                      src={post.mediaUrl}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-2 left-2">
                    <Badge className={statusInfo?.color}>
                      <Icon className={`w-3 h-3 mr-1 ${post.status === "processing" ? "animate-spin" : ""}`} />
                      {statusInfo?.label}
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-4">
                  {/* Profile Badge */}
                  {post.brandProfile && profiles.length > 1 && (
                    <div className="mb-2">
                      <Badge variant="outline" className="text-xs">
                        <Building2 className="w-3 h-3 mr-1" />
                        {post.brandProfile.name || post.brandProfile.businessName}
                      </Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-3">
                    {post.instagramIncluded && (
                      <Instagram className="w-4 h-4 text-pink-600" />
                    )}
                    {post.facebookIncluded && (
                      <Facebook className="w-4 h-4 text-blue-600" />
                    )}
                    {post.tiktokIncluded && <TikTokIcon />}
                    {post.linkedinIncluded && (
                      <Linkedin className="w-4 h-4 text-blue-700" />
                    )}
                    {post.whatsappIncluded && (
                      <MessageCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-3">
                    {post.publishedAt
                      ? `Published ${new Date(post.publishedAt).toLocaleDateString()}`
                      : `Created ${new Date(post.createdAt).toLocaleDateString()}`}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => router.push(`/post/${post.id}`)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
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
