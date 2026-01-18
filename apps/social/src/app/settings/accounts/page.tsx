"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Instagram, Facebook, Linkedin, Youtube, Loader2, Check, ExternalLink, Trash2 } from "lucide-react";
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
  const searchParams = useSearchParams();
  const router = useRouter();
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [profiles, setProfiles] = useState<BrandProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);

  // Handle URL params from OAuth callback
  useEffect(() => {
    const connected = searchParams.get("connected");
    const error = searchParams.get("error");
    const message = searchParams.get("message");

    if (connected) {
      toast.success(`${connected.charAt(0).toUpperCase() + connected.slice(1)} connected successfully!`);
      // Clear the URL params
      router.replace("/settings/accounts");
    } else if (error) {
      toast.error(message || `Connection failed: ${error}`);
      router.replace("/settings/accounts");
    }
  }, [searchParams, router]);

  const TikTokIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );

  const XIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );

  const ThreadsIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.91 3.589 12c.027 3.086.718 5.488 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.182.408-2.256 1.33-3.024.9-.75 2.1-1.238 3.39-1.374a10.9 10.9 0 0 1 1.398-.065c.832 0 1.643.08 2.412.24.256-1.327.292-2.517.108-3.55-.257-1.44-.857-2.593-1.787-3.43C14.629 3.006 13.432 2.59 12 2.59c-2.17 0-4.107.654-5.583 1.876-1.585 1.307-2.49 3.18-2.74 5.544H1.5c.28-3.063 1.368-5.52 3.305-7.317C6.685.859 9.147.009 12 .009c2.166 0 4.08.444 5.63 1.32 1.594.9 2.815 2.177 3.585 3.755.796 1.633 1.013 3.495.646 5.538l-.027.128c.9.524 1.6 1.25 2.035 2.138.694 1.412.744 3.193.14 5.017-.554 1.668-1.562 3.032-3.008 4.063-1.57 1.121-3.584 1.73-5.978 1.808l-.037.001zm-1.418-8.674c-.808.063-1.508.299-2.01.679-.396.299-.594.669-.565 1.04.033.43.316.816.803 1.1.54.315 1.247.465 2.046.435 1.01-.055 1.757-.442 2.283-1.183.395-.557.644-1.283.771-2.223-.82-.144-1.69-.206-2.585-.148l-.743.3z"/>
    </svg>
  );

  const PinterestIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/>
    </svg>
  );

  const BlueskyIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"/>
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
      icon: Linkedin,
      color: "bg-blue-700",
    },
    {
      id: "youtube",
      name: "YouTube",
      icon: Youtube,
      color: "bg-red-600",
    },
    {
      id: "x",
      name: "X (Twitter)",
      icon: XIcon,
      color: "bg-black",
    },
    {
      id: "threads",
      name: "Threads",
      icon: ThreadsIcon,
      color: "bg-black",
    },
    {
      id: "pinterest",
      name: "Pinterest",
      icon: PinterestIcon,
      color: "bg-red-700",
    },
    {
      id: "bluesky",
      name: "Bluesky",
      icon: BlueskyIcon,
      color: "bg-sky-500",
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
    // Show as connected if user has this platform connected to ANY profile
    // This prevents confusion when accounts are synced to a different profile
    return accounts.some((a) => a.platform === platformId);
  };

  const getConnectedAccount = (platformId: string) => {
    // Prefer account for selected profile, fall back to any profile
    const forSelectedProfile = accounts.find(
      (a) => a.platform === platformId && a.brandProfileId === selectedProfileId
    );
    if (forSelectedProfile) return forSelectedProfile;
    return accounts.find((a) => a.platform === platformId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Connected Accounts</h1>
          <p className="text-muted-foreground">Manage social media connections for your brand profiles</p>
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
                        <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Connected as @{connectedAccount.username}
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground">Not connected</p>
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
                        className="text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50"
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

      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardHeader>
          <CardTitle className="text-foreground">About Connections</CardTitle>
          <CardDescription className="text-blue-700 dark:text-blue-400">
            Social accounts are connected per brand profile. Each profile can have its own set of
            connected accounts, allowing you to publish to different accounts for different brands.
            Your login credentials are never stored on our servers - we use secure OAuth connections.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
