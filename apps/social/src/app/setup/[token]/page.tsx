"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Check,
  CreditCard,
  Instagram,
  Facebook,
  Loader2,
  MessageCircle,
  Sparkles,
  ExternalLink,
  Copy,
  CheckCircle2,
} from "lucide-react";

// Credit packages
const CREDIT_PACKAGES = [
  {
    id: "starter",
    credits: 10,
    price: 99, // In Rands
    priceDisplay: "R99",
    perPost: "R9.90",
    popular: false,
  },
  {
    id: "growth",
    credits: 25,
    price: 199,
    priceDisplay: "R199",
    perPost: "R7.96",
    savings: "20%",
    popular: true,
  },
  {
    id: "scale",
    credits: 50,
    price: 349,
    priceDisplay: "R349",
    perPost: "R6.98",
    savings: "30%",
    popular: false,
  },
];

interface UserData {
  id: string;
  name: string | null;
  creditBalance: number;
  status: string;
  brandProfile: {
    businessName: string | null;
  } | null;
  connectedAccounts: {
    platform: string;
    platformUsername: string | null;
  }[];
}

export default function SetupPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = params.token as string;
  const defaultTab = searchParams.get("tab") || "credits";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<UserData | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<string>("growth");
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Validate token and load user data
  useEffect(() => {
    async function validateToken() {
      try {
        const res = await fetch(`/api/setup/validate?token=${token}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Invalid or expired link");
          return;
        }

        setUser(data.user);
      } catch (err) {
        setError("Something went wrong. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    validateToken();
  }, [token]);

  const handlePurchase = async () => {
    setProcessing(true);
    try {
      const res = await fetch("/api/setup/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          packageId: selectedPackage,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Purchase failed");
      }

      // Redirect to payment URL (e.g., Stripe checkout)
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        // If no checkout URL (e.g., credits added directly), refresh
        setUser(data.user);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleConnectAccount = async (platform: string) => {
    // Redirect to OAuth flow
    window.location.href = `/api/accounts/connect?platform=${platform}&token=${token}`;
  };

  const copyWhatsAppNumber = () => {
    navigator.clipboard.writeText("+14155238886");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-gray-600">Loading your account...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle className="text-red-600">Link Expired</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-gray-600 mb-4">
              Send any message to our WhatsApp bot to get a new link.
            </p>
            <Button onClick={copyWhatsAppNumber} variant="outline">
              {copied ? (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy WhatsApp Number
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) return null;

  const hasCredits = user.creditBalance > 0;
  const connectedPlatforms = user.connectedAccounts.map((a) => a.platform);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome{user.name ? `, ${user.name}` : ""}!
          </h1>
          {user.brandProfile?.businessName && (
            <p className="text-gray-600 mt-1">{user.brandProfile.businessName}</p>
          )}
        </div>

        {/* Status Card */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Your Balance</p>
                <p className="text-3xl font-bold">
                  {user.creditBalance} <span className="text-lg font-normal text-gray-500">credits</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Status</p>
                <Badge variant={hasCredits ? "default" : "secondary"}>
                  {hasCredits ? "Ready to use" : "Add credits to start"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 1: Add Credits */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${hasCredits ? "bg-green-100 text-green-600" : "bg-primary text-white"}`}>
                {hasCredits ? <Check className="h-5 w-5" /> : "1"}
              </div>
              <div>
                <CardTitle className="text-lg">Add Credits</CardTitle>
                <CardDescription>
                  {hasCredits
                    ? `You have ${user.creditBalance} credits`
                    : "Purchase credits to start creating posts"}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          {!hasCredits && (
            <CardContent>
              <div className="grid gap-3">
                {CREDIT_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    onClick={() => setSelectedPackage(pkg.id)}
                    className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedPackage === pkg.id
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {pkg.popular && (
                      <Badge className="absolute -top-2 right-4 bg-primary">
                        Most Popular
                      </Badge>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">
                          {pkg.credits} credits
                          {pkg.savings && (
                            <span className="ml-2 text-sm text-green-600">
                              Save {pkg.savings}
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-gray-500">
                          {pkg.perPost} per post
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold">{pkg.priceDisplay}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                className="w-full mt-4"
                size="lg"
                onClick={handlePurchase}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Continue to Payment
                  </>
                )}
              </Button>
            </CardContent>
          )}
        </Card>

        {/* Step 2: Connect Accounts (Optional) */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${connectedPlatforms.length > 0 ? "bg-green-100 text-green-600" : "bg-gray-200 text-gray-600"}`}>
                {connectedPlatforms.length > 0 ? <Check className="h-5 w-5" /> : "2"}
              </div>
              <div>
                <CardTitle className="text-lg">
                  Connect Social Accounts
                  <Badge variant="outline" className="ml-2">Optional</Badge>
                </CardTitle>
                <CardDescription>
                  Connect to auto-publish, or skip and copy/paste your captions
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Instagram */}
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                    <Instagram className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">Instagram</p>
                    {connectedPlatforms.includes("instagram") ? (
                      <p className="text-sm text-green-600">Connected</p>
                    ) : (
                      <p className="text-sm text-gray-500">Not connected</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={connectedPlatforms.includes("instagram") ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleConnectAccount("instagram")}
                >
                  {connectedPlatforms.includes("instagram") ? "Reconnect" : "Connect"}
                </Button>
              </div>

              {/* Facebook */}
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                    <Facebook className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">Facebook</p>
                    {connectedPlatforms.includes("facebook") ? (
                      <p className="text-sm text-green-600">Connected</p>
                    ) : (
                      <p className="text-sm text-gray-500">Not connected</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={connectedPlatforms.includes("facebook") ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleConnectAccount("facebook")}
                >
                  {connectedPlatforms.includes("facebook") ? "Reconnect" : "Connect"}
                </Button>
              </div>

              {/* TikTok */}
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                    <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">TikTok</p>
                    {connectedPlatforms.includes("tiktok") ? (
                      <p className="text-sm text-green-600">Connected</p>
                    ) : (
                      <p className="text-sm text-gray-500">Not connected</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={connectedPlatforms.includes("tiktok") ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleConnectAccount("tiktok")}
                >
                  {connectedPlatforms.includes("tiktok") ? "Reconnect" : "Connect"}
                </Button>
              </div>

              {/* LinkedIn */}
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center">
                    <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">LinkedIn</p>
                    {connectedPlatforms.includes("linkedin") ? (
                      <p className="text-sm text-green-600">Connected</p>
                    ) : (
                      <p className="text-sm text-gray-500">Not connected</p>
                    )}
                  </div>
                </div>
                <Button
                  variant={connectedPlatforms.includes("linkedin") ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleConnectAccount("linkedin")}
                >
                  {connectedPlatforms.includes("linkedin") ? "Reconnect" : "Connect"}
                </Button>
              </div>
            </div>

            <p className="text-sm text-gray-500 mt-4 text-center">
              Without connected accounts, you&apos;ll receive captions to copy & paste manually.
            </p>
          </CardContent>
        </Card>

        {/* All Done */}
        {hasCredits && (
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-green-900">
                  You&apos;re all set!
                </h3>
                <p className="text-green-700 mt-1">
                  Head back to WhatsApp and send a photo to create your first post.
                </p>
                <div className="mt-4 flex gap-3 justify-center">
                  <Button variant="outline" onClick={copyWhatsAppNumber}>
                    {copied ? (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy Number
                      </>
                    )}
                  </Button>
                  <Button asChild>
                    <a
                      href={`https://wa.me/14155238886`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Open WhatsApp
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Need help?{" "}
            <a href="mailto:support@kaziki.app" className="text-primary hover:underline">
              Contact support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
