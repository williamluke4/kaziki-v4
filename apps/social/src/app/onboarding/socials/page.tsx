"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Share2, Instagram, Facebook, ChevronRight, ChevronLeft, Check } from "lucide-react";

interface ConnectedPlatform {
  platform: string;
  connected: boolean;
  username?: string;
}

export default function OnboardingStep2() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [analyzeHistory, setAnalyzeHistory] = useState(true);
  const [platforms, setPlatforms] = useState<ConnectedPlatform[]>([
    { platform: "instagram", connected: false },
    { platform: "facebook", connected: false },
    { platform: "tiktok", connected: false },
  ]);

  const connectPlatform = async (platform: string) => {
    setIsLoading(true);
    try {
      // In production, this would open an OAuth flow via Ayrshare
      const response = await fetch(`/api/accounts/connect?platform=${platform}`);
      const data = await response.json();

      if (data.url) {
        // Redirect to OAuth flow
        window.location.href = data.url;
      } else {
        // For demo, simulate connection
        setPlatforms((prev) =>
          prev.map((p) =>
            p.platform === platform
              ? { ...p, connected: true, username: `@demo_${platform}` }
              : p
          )
        );
        toast.success(`${platform} connected!`);
      }
    } catch {
      toast.error(`Failed to connect ${platform}`);
    } finally {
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
            <span>Step 2 of 4</span>
            <span>Connect Socials</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div className="h-2 bg-blue-600 rounded-full w-2/4"></div>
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
            {/* Instagram */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <Instagram className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Instagram</p>
                  {platforms[0].connected && (
                    <p className="text-sm text-gray-500">{platforms[0].username}</p>
                  )}
                </div>
              </div>
              {platforms[0].connected ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Check className="w-5 h-5" />
                  <span className="text-sm font-medium">Connected</span>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => connectPlatform("instagram")}
                  disabled={isLoading}
                >
                  Connect
                </Button>
              )}
            </div>

            {/* Facebook */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Facebook className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium">Facebook</p>
                  {platforms[1].connected && (
                    <p className="text-sm text-gray-500">{platforms[1].username}</p>
                  )}
                </div>
              </div>
              {platforms[1].connected ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Check className="w-5 h-5" />
                  <span className="text-sm font-medium">Connected</span>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => connectPlatform("facebook")}
                  disabled={isLoading}
                >
                  Connect
                </Button>
              )}
            </div>

            {/* TikTok */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white">
                  <TikTokIcon />
                </div>
                <div>
                  <p className="font-medium">TikTok</p>
                  {platforms[2].connected && (
                    <p className="text-sm text-gray-500">{platforms[2].username}</p>
                  )}
                </div>
              </div>
              {platforms[2].connected ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Check className="w-5 h-5" />
                  <span className="text-sm font-medium">Connected</span>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => connectPlatform("tiktok")}
                  disabled={isLoading}
                >
                  Connect
                </Button>
              )}
            </div>

            {/* Analyze history option */}
            <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg mt-6">
              <Checkbox
                id="analyzeHistory"
                checked={analyzeHistory}
                onCheckedChange={(checked) => setAnalyzeHistory(checked as boolean)}
              />
              <div>
                <Label htmlFor="analyzeHistory" className="font-medium cursor-pointer">
                  Analyze my posting history
                </Label>
                <p className="text-sm text-gray-500 mt-1">
                  We&apos;ll learn your brand voice from your existing posts to create more on-brand
                  content
                </p>
              </div>
            </div>

            {/* Skip option */}
            <div className="p-4 border border-dashed rounded-lg bg-gray-50 mt-6">
              <button
                onClick={handleSkip}
                className="w-full text-center text-gray-600 hover:text-gray-900"
              >
                <p className="font-medium">Skip for now - I&apos;ll post manually</p>
                <p className="text-sm text-gray-500 mt-1">
                  You can still use AI to generate posts, then copy and paste them yourself
                </p>
              </button>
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
                onClick={handleContinue}
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Continue with Auto-Publish"}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
