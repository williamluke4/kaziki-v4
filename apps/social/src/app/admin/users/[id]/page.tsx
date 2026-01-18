"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Loader2,
  ChevronLeft,
  User,
  Mail,
  CreditCard,
  Calendar,
  Image,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

interface UserDetail {
  id: string;
  email: string;
  name: string | null;
  creditBalance: number;
  role: string;
  onboardingComplete: boolean;
  whatsappNumber: string | null;
  whatsappVerified: boolean;
  createdAt: string;
  brandProfile: {
    businessName: string | null;
    description: string | null;
    location: string | null;
    industry: string | null;
    primaryTone: string | null;
  } | null;
  posts: {
    id: string;
    status: string;
    mediaType: string;
    createdAt: string;
    estimatedCost: number | null;
  }[];
  transactions: {
    id: string;
    amount: number;
    type: string;
    description: string | null;
    createdAt: string;
  }[];
}

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [user, setUser] = useState<UserDetail | null>(null);
  const [creditAdjustment, setCreditAdjustment] = useState("");

  useEffect(() => {
    fetchUser();
  }, [userId]);

  const fetchUser = async () => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setUser(data);
      } else {
        toast.error("User not found");
        router.push("/admin/users");
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
      toast.error("Failed to load user");
    } finally {
      setIsLoading(false);
    }
  };

  const adjustCredits = async () => {
    const amount = parseFloat(creditAdjustment);
    if (isNaN(amount)) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/credits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });

      if (response.ok) {
        toast.success(`Credits ${amount >= 0 ? "added" : "removed"} successfully`);
        setCreditAdjustment("");
        fetchUser();
      } else {
        toast.error("Failed to adjust credits");
      }
    } catch {
      toast.error("Failed to adjust credits");
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "published":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "pending":
      case "scheduled":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{user.name || "Unnamed User"}</h1>
          <p className="text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* User Info */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                User Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-muted-foreground">Email</Label>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  {user.email}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Role</Label>
                <p>
                  <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                    {user.role}
                  </Badge>
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Onboarding</Label>
                <p>
                  <Badge variant={user.onboardingComplete ? "default" : "outline"}>
                    {user.onboardingComplete ? "Complete" : "Incomplete"}
                  </Badge>
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">WhatsApp</Label>
                <p className="text-sm">
                  {user.whatsappNumber || "Not connected"}
                  {user.whatsappVerified && (
                    <Badge variant="outline" className="ml-2 text-green-600">
                      Verified
                    </Badge>
                  )}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Joined</Label>
                <p className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Credits */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Credits
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <p className="text-4xl font-bold text-foreground">${user.creditBalance.toFixed(2)}</p>
                <p className="text-sm text-muted-foreground">Current Balance</p>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Amount (e.g., 5 or -2)"
                  value={creditAdjustment}
                  onChange={(e) => setCreditAdjustment(e.target.value)}
                />
                <Button onClick={adjustCredits} disabled={isSaving}>
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Adjust"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter positive to add credits, negative to remove
              </p>
            </CardContent>
          </Card>

          {/* Brand Profile */}
          {user.brandProfile && (
            <Card>
              <CardHeader>
                <CardTitle>Brand Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {user.brandProfile.businessName && (
                  <div>
                    <span className="text-muted-foreground">Business: </span>
                    {user.brandProfile.businessName}
                  </div>
                )}
                {user.brandProfile.industry && (
                  <div>
                    <span className="text-muted-foreground">Industry: </span>
                    {user.brandProfile.industry}
                  </div>
                )}
                {user.brandProfile.location && (
                  <div>
                    <span className="text-muted-foreground">Location: </span>
                    {user.brandProfile.location}
                  </div>
                )}
                {user.brandProfile.primaryTone && (
                  <div>
                    <span className="text-muted-foreground">Tone: </span>
                    {user.brandProfile.primaryTone}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Posts & Transactions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Posts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Image className="w-5 h-5" />
                Recent Posts ({user.posts.length})
              </CardTitle>
              <CardDescription>Last 10 posts by this user</CardDescription>
            </CardHeader>
            <CardContent>
              {user.posts.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No posts yet</p>
              ) : (
                <div className="space-y-2">
                  {user.posts.slice(0, 10).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-center justify-between p-3 bg-background rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        {getStatusIcon(post.status)}
                        <div>
                          <p className="text-sm font-medium capitalize">{post.status}</p>
                          <p className="text-xs text-muted-foreground">
                            {post.mediaType} - {new Date(post.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          ${post.estimatedCost?.toFixed(2) || "0.00"}
                        </p>
                        <Link
                          href={`/post/${post.id}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Credit history for this user</CardDescription>
            </CardHeader>
            <CardContent>
              {user.transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No transactions yet</p>
              ) : (
                <div className="space-y-2">
                  {user.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 bg-background rounded-lg"
                    >
                      <div>
                        <p className="text-sm font-medium capitalize">{tx.type}</p>
                        <p className="text-xs text-muted-foreground">
                          {tx.description || "No description"} -{" "}
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <p
                        className={`text-sm font-medium ${
                          tx.amount >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {tx.amount >= 0 ? "+" : ""}${tx.amount.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
