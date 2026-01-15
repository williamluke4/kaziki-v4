"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Share2, Instagram, Facebook, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";

interface ConnectedPlatform {
  platform: string;
  connected: boolean;
  username?: string;
}

interface ConnectedAccount {
  platform: string;
  platformUsername: string;
}

function OnboardingStep2Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [analyzeHistory, setAnalyzeHistory] = useState(true);
  const [platforms, setPlatforms] = useState<ConnectedPlatform[]>([
    { platform: "instagram", connected: false },
    { platform: "facebook", connected: false },
    { platform: "tiktok", connected: false },
  ]);

  // Fetch connected accounts and handle success message
  useEffect(() => {
    const connected = searchParams.get("connected");
    if (connected) {
      toast.success(`${connected} connected successfully!`);
      router.replace("/onboarding/socials");
    }

    // Fetch actual connected accounts
    const fetchAccounts = async () => {
      try {
        const response = await fetch("/api/accounts");
        if (response.ok) {
          const accounts: ConnectedAccount[] = await response.json();
          setPlatforms((prev) =>
            prev.map((p) => {
              const account = accounts.find((a) => a.platform === p.platform);
              return account
                ? { ...p, connected: true, username: account.platformUsername }
                : p;
            })
          );
        }
      } catch {
        // Silently fail - will show as not connected
      }
    };

    fetchAccounts();
  }, [searchParams, router]);

  const connectPlatform = async (platform: string) => {
    setIsLoading(true);
    try {
      // Request OAuth URL with returnTo so we come back to onboarding
      const returnTo = encodeURIComponent("/onboarding/socials");
      const response = await fetch(`/api/accounts/connect?platform=${platform}&returnTo=${returnTo}`);
      const data = await response.json();

      if (data.url) {
        // Redirect to OAuth flow - will return here after completion
        window.location.href = data.url;
      } else {
        toast.error("Failed to get connection URL");
        setIsLoading(false);
      }
    } catch {
      toast.error(`Failed to connect ${platform}`);
      setIsLoading(false);
    }
  };

  const handleContinue = async () => {
    const connectedCount = platforms.filter((p) => p.connected).length;

    if (connectedCount === 0) {
      toast.error("Please connect at least one social account, or skip to post manually");
      return;
    }

    setIsLoading(true);
    try {
      // Save analysis preference
      if (analyzeHistory) {
        await fetch("/api/brand/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ analyzeHistory: true }),
        });
      }

      router.push("/onboarding/brand");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    router.push("/onboarding/brand");
  };

  const TikTokIcon = () => (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-xl mx-auto">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span>Step 2 of 3</span>
            <span>Connect Socials</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div className="h-2 bg-blue-600 rounded-full w-2/3"></div>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Share2 className="w-6 h-6 text-purple-600" />
            </div>
            <CardTitle>Connect your social accounts</CardTitle>
            <CardDescription>
              Connect for auto-publishing, or skip to copy and paste posts manually
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Social Connections */}
            <div className="space-y-4">
              {/* Instagram */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                    <Instagram className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">Instagram</p>
                    {platforms.find(p => p.platform === "instagram")?.connected && (
                      <p className="text-sm text-green-600">{platforms.find(p => p.platform === "instagram")?.username}</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={platforms.find(p => p.platform === "instagram")?.connected ? "secondary" : "outline"}
                  onClick={() => connectPlatform("instagram")}
                  disabled={isLoading}
                >
                  {platforms.find(p => p.platform === "instagram")?.connected ? "Connected" : "Connect"}
                </Button>
              </div>

              {/* Facebook */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                    <Facebook className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">Facebook</p>
                    {platforms.find(p => p.platform === "facebook")?.connected && (
                      <p className="text-sm text-green-600">{platforms.find(p => p.platform === "facebook")?.username}</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={platforms.find(p => p.platform === "facebook")?.connected ? "secondary" : "outline"}
                  onClick={() => connectPlatform("facebook")}
                  disabled={isLoading}
                >
                  {platforms.find(p => p.platform === "facebook")?.connected ? "Connected" : "Connect"}
                </Button>
              </div>

              {/* TikTok */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white">
                    <TikTokIcon />
                  </div>
                  <div>
                    <p className="font-medium">TikTok</p>
                    {platforms.find(p => p.platform === "tiktok")?.connected && (
                      <p className="text-sm text-green-600">{platforms.find(p => p.platform === "tiktok")?.username}</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={platforms.find(p => p.platform === "tiktok")?.connected ? "secondary" : "outline"}
                  onClick={() => connectPlatform("tiktok")}
                  disabled={isLoading}
                >
                  {platforms.find(p => p.platform === "tiktok")?.connected ? "Connected" : "Connect"}
                </Button>
              </div>

              {/* Analyze history option */}
              <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                <Checkbox
                  id="analyzeHistory"
                  checked={analyzeHistory}
                  onCheckedChange={(checked) => setAnalyzeHistory(checked as boolean)}
                />
                <div>
                  <Label htmlFor="analyzeHistory" className="font-medium">
                    Analyze my posting history
                  </Label>
                  <p className="text-sm text-gray-500 mt-1">
                    We&apos;ll learn your brand voice from your existing posts
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push("/onboarding")}
                disabled={isLoading}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                className="flex-1"
                onClick={platforms.some(p => p.connected) ? handleContinue : handleSkip}
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Continue"}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function OnboardingStep2() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    }>
      <OnboardingStep2Content />
    </Suspense>
  );
}
