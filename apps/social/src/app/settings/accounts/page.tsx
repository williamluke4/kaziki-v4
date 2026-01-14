"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Instagram, Facebook, Check, Loader2, ExternalLink } from "lucide-react";

interface ConnectedAccount {
  platform: string;
  platformUsername: string;
  connectedAt: string;
}

export default function AccountsSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/accounts");
      if (response.ok) {
        const data = await response.json();
        setAccounts(data);
      }
    } catch {
      toast.error("Failed to load accounts");
    } finally {
      setIsLoading(false);
    }
  };

  const connectPlatform = async (platform: string) => {
    setConnecting(platform);
    try {
      const response = await fetch(`/api/accounts/connect?platform=${platform}`);
      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        // Demo mode - simulate connection
        setAccounts([
          ...accounts,
          {
            platform,
            platformUsername: `@demo_${platform}`,
            connectedAt: new Date().toISOString(),
          },
        ]);
        toast.success(`${platform} connected!`);
      }
    } catch {
      toast.error(`Failed to connect ${platform}`);
    } finally {
      setConnecting(null);
    }
  };

  const disconnectPlatform = async (platform: string) => {
    try {
      await fetch(`/api/accounts/${platform}`, { method: "DELETE" });
      setAccounts(accounts.filter((a) => a.platform !== platform));
      toast.success(`${platform} disconnected`);
    } catch {
      toast.error(`Failed to disconnect ${platform}`);
    }
  };

  const TikTokIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Connected Accounts</h1>
        <p className="text-gray-500">Manage your social media connections</p>
      </div>

      <div className="grid gap-4">
        {platforms.map((platform) => {
          const account = accounts.find((a) => a.platform === platform.id);
          const Icon = platform.icon;

          return (
            <Card key={platform.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 ${platform.color} rounded-lg flex items-center justify-center text-white`}
                    >
                      <Icon />
                    </div>
                    <div>
                      <p className="font-medium">{platform.name}</p>
                      {account ? (
                        <p className="text-sm text-gray-500">
                          {account.platformUsername} • Connected{" "}
                          {new Date(account.connectedAt).toLocaleDateString()}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500">Not connected</p>
                      )}
                    </div>
                  </div>

                  {account ? (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-green-600 text-sm">
                        <Check className="w-4 h-4" />
                        Connected
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => disconnectPlatform(platform.id)}
                      >
                        Disconnect
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={() => connectPlatform(platform.id)}
                      disabled={connecting === platform.id}
                    >
                      {connecting === platform.id ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <ExternalLink className="w-4 h-4 mr-2" />
                      )}
                      Connect
                    </Button>
                  )}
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
            We use Ayrshare to securely connect to your social accounts. Your login
            credentials are never stored on our servers. You can revoke access at any
            time.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
