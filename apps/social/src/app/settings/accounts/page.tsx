"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Instagram, Facebook, Loader2, Check, ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface ConnectedAccount {
  id: string;
  platform: string;
  username: string;
  brandProfileId: string;
}

interface BrandProfile {
  id: string;
  name: string;
  businessName: string | null;
  isDefault: boolean;
}

export default function AccountsSettingsPage() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);

  const TikTokIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  const LinkedInIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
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
    {
      id: "linkedin",
      name: "LinkedIn",
      icon: LinkedInIcon,
      color: "bg-blue-700",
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
        setProfiles(profilesData.profiles || []);
        // Select default profile or first profile
        const defaultProfile = profilesData.profiles?.find((p: BrandProfile) => p.isDefault);
        if (defaultProfile) {
          setSelectedProfileId(defaultProfile.id);
        } else if (profilesData.profiles?.length > 0) {
          setSelectedProfileId(profilesData.profiles[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const connectPlatform = async (platform: string) => {
    if (!selectedProfileId) {
      toast.error("Please select a brand profile first");
      return;
    }

    setConnectingPlatform(platform);
    try {
      const response = await fetch(
        `/api/accounts/connect?platform=${platform}&brandProfileId=${selectedProfileId}`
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

  const disconnectAccount = async (accountId: string) => {
    setDisconnectingId(accountId);
    try {
      const response = await fetch(`/api/accounts/${accountId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to disconnect");
      }

      setAccounts(accounts.filter((a) => a.id !== accountId));
      toast.success("Account disconnected");
    } catch {
      toast.error("Failed to disconnect account");
    } finally {
      setDisconnectingId(null);
    }
  };

  const isConnected = (platformId: string) => {
    return accounts.some(
      (a) => a.platform === platformId && a.brandProfileId === selectedProfileId
    );
  };

  const getConnectedAccount = (platformId: string) => {
    return accounts.find(
      (a) => a.platform === platformId && a.brandProfileId === selectedProfileId
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Connected Accounts</h1>
          <p className="text-gray-500">Manage social media connections for your brand profiles</p>
        </div>
      </div>

      {/* Profile Selector */}
      {profiles.length > 1 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium">Brand Profile:</label>
              <Select value={selectedProfileId} onValueChange={setSelectedProfileId}>
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Select a profile" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name || profile.businessName || "Unnamed Profile"}
                      {profile.isDefault && " (Default)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Platforms */}
      <div className="grid gap-4">
        {platforms.map((platform) => {
          const Icon = platform.icon;
          const connected = isConnected(platform.id);
          const connectedAccount = getConnectedAccount(platform.id);
          const isConnecting = connectingPlatform === platform.id;
          const isDisconnecting = disconnectingId === connectedAccount?.id;

          return (
            <Card key={platform.id}>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 ${platform.color} rounded-lg flex items-center justify-center text-white flex-shrink-0`}
                    >
                      <Icon />
                    </div>
                    <div>
                      <p className="font-medium">{platform.name}</p>
                      {connected && connectedAccount ? (
                        <p className="text-sm text-green-600 flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Connected as @{connectedAccount.username}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500">Not connected</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {connected ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => connectedAccount && disconnectAccount(connectedAccount.id)}
                        disabled={isDisconnecting}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        {isDisconnecting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Trash2 className="w-4 h-4 mr-1" />
                            Disconnect
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => connectPlatform(platform.id)}
                        disabled={isConnecting || !selectedProfileId}
                        size="sm"
                      >
                        {isConnecting ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-1" />
                        ) : (
                          <ExternalLink className="w-4 h-4 mr-1" />
                        )}
                        Connect
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-900">About Connections</CardTitle>
          <CardDescription className="text-blue-700">
            Social accounts are connected per brand profile. Each profile can have its own set of
            connected accounts, allowing you to publish to different accounts for different brands.
            Your login credentials are never stored on our servers - we use secure OAuth connections.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
