"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Share2, Instagram, Facebook, ChevronRight, ChevronLeft, Loader2, Check, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface ConnectedAccount {
  id: string;
  platform: string;
  username: string;
}

interface BrandProfile {
  id: string;
  name: string;
  isDefault: boolean;
}

export default function OnboardingStep2() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [defaultProfile, setDefaultProfile] = useState<BrandProfile | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);

  const TikTokIcon = () => (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  const platforms = [
    {
      id: "instagram",
      name: "Instagram",
      icon: Instagram,
      color: "bg-gradient-to-br from-purple-500 to-pink-500",
    },
    {
      id: "facebook",
      name: "Facebook",
      icon: Facebook,
      color: "bg-blue-600",
    },
    {
      id: "tiktok",
      name: "TikTok",
      icon: TikTokIcon,
      color: "bg-black",
    },
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [accountsRes, profilesRes] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/brand"),
      ]);

      if (accountsRes.ok) {
        const accountsData = await accountsRes.json();
        setAccounts(accountsData);
      }

      if (profilesRes.ok) {
        const profilesData = await profilesRes.json();
        const profile = profilesData.profiles?.find((p: BrandProfile) => p.isDefault) || profilesData.profiles?.[0];
        setDefaultProfile(profile || null);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsFetching(false);
    }
  };

  const handleContinue = () => {
    setIsLoading(true);
    router.push("/onboarding/brand");
  };

  const connectPlatform = async (platform: string) => {
    if (!defaultProfile) {
      toast.error("No brand profile found. Please go back and complete step 1.");
      return;
    }

    setConnectingPlatform(platform);
    try {
      const response = await fetch(
        `/api/accounts/connect?platform=${platform}&brandProfileId=${defaultProfile.id}`
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to start connection");
      }

      const data = await response.json();
      // Redirect to OAuth URL
      window.location.href = data.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to connect");
      setConnectingPlatform(null);
    }
  };

  const isConnected = (platformId: string) => {
    return accounts.some((a) => a.platform === platformId);
  };

  const getConnectedAccount = (platformId: string) => {
    return accounts.find((a) => a.platform === platformId);
  };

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
              Connect your accounts to enable auto-publishing, or skip this step and copy posts manually.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isFetching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : (
              <>
                {/* Social Connections */}
                <div className="space-y-4">
                  {platforms.map((platform) => {
                    const Icon = platform.icon;
                    const connected = isConnected(platform.id);
                    const connectedAccount = getConnectedAccount(platform.id);
                    const isConnecting = connectingPlatform === platform.id;

                    return (
                      <div
                        key={platform.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 ${platform.color} rounded-lg flex items-center justify-center text-white`}
                          >
                            <Icon />
                          </div>
                          <div>
                            <p className="font-medium">{platform.name}</p>
                            {connected && connectedAccount && (
                              <p className="text-xs text-green-600 flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                @{connectedAccount.username}
                              </p>
                            )}
                          </div>
                        </div>
                        {connected ? (
                          <span className="text-sm text-green-600 flex items-center gap-1">
                            <Check className="w-4 h-4" />
                            Connected
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => connectPlatform(platform.id)}
                            disabled={isConnecting}
                          >
                            {isConnecting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <ExternalLink className="w-4 h-4 mr-1" />
                                Connect
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {accounts.length === 0 && (
                  <p className="text-sm text-gray-500 text-center">
                    You can skip this step and connect accounts later in Settings.
                  </p>
                )}
              </>
            )}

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
                {isLoading ? "Loading..." : accounts.length > 0 ? "Continue" : "Skip for now"}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
