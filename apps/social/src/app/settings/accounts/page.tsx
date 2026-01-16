"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Instagram, Facebook } from "lucide-react";

export default function AccountsSettingsPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Connected Accounts</h1>
          <p className="text-gray-500">Manage social media connections for your brand profiles</p>
        </div>
      </div>

      {/* Coming Soon Notice */}
      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="py-4">
          <p className="text-amber-800 text-center">
            Auto-publishing to social accounts is coming soon! For now, you can copy your generated posts and paste them manually.
          </p>
        </CardContent>
      </Card>

      {/* Greyed Out Platforms */}
      <div className="grid gap-4 opacity-50">
        {platforms.map((platform) => {
          const Icon = platform.icon;

          return (
            <Card key={platform.id} className="bg-gray-50">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 ${platform.color} rounded-lg flex items-center justify-center text-white flex-shrink-0 grayscale`}
                    >
                      <Icon />
                    </div>
                    <div>
                      <p className="font-medium text-gray-500">{platform.name}</p>
                      <p className="text-sm text-gray-400">Not connected</p>
                    </div>
                  </div>

                  <Badge variant="secondary" className="text-xs w-fit">
                    Coming Soon
                  </Badge>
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
            When available, social accounts will be connected per brand profile. Each profile will have its own set of
            connected accounts, allowing you to publish to different accounts for different brands.
            Your login credentials will never be stored on our servers.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
