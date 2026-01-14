"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { MessageCircle, Copy, ExternalLink, ChevronLeft, Check, Loader2 } from "lucide-react";

// This should be your Twilio WhatsApp number
const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "+1 415 523 8886";
const WHATSAPP_FORMATTED = WHATSAPP_NUMBER.replace(/\s/g, "");

export default function OnboardingStep4() {
  const router = useRouter();
  const { update } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  const copyNumber = () => {
    navigator.clipboard.writeText(WHATSAPP_NUMBER);
    toast.success("Number copied to clipboard");
  };

  const openWhatsApp = () => {
    window.open(
      `https://wa.me/${WHATSAPP_FORMATTED}?text=Hi%20Kaziki!%20I%27d%20like%20to%20connect%20my%20account.`,
      "_blank"
    );
    // Start checking for verification
    setIsVerifying(true);
    checkVerification();
  };

  const checkVerification = async () => {
    // Poll for verification status
    for (let i = 0; i < 30; i++) {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      try {
        const response = await fetch("/api/whatsapp/verify-status");
        const data = await response.json();

        if (data.verified) {
          setVerified(true);
          setIsVerifying(false);
          toast.success("WhatsApp connected!");
          return;
        }
      } catch {
        // Continue polling
      }
    }

    setIsVerifying(false);
  };

  const completeOnboarding = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
      await update({ onboardingComplete: true });
      router.push("/dashboard");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const skipWhatsApp = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/onboarding/complete", { method: "POST" });
      await update({ onboardingComplete: true });
      router.push("/dashboard");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-xl mx-auto">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span>Step 4 of 4</span>
            <span>WhatsApp (Optional)</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div className="h-2 bg-blue-600 rounded-full w-full"></div>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="w-6 h-6 text-green-600" />
            </div>
            <CardTitle>Connect WhatsApp (Optional)</CardTitle>
            <CardDescription>
              Send photos via WhatsApp and approve posts with a simple reply
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!verified ? (
              <>
                {/* WhatsApp number */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">
                    Send a message to our WhatsApp bot:
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-mono font-bold">{WHATSAPP_NUMBER}</span>
                    <Button variant="outline" size="sm" onClick={copyNumber}>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                </div>

                {/* Open WhatsApp button */}
                <Button className="w-full" onClick={openWhatsApp} disabled={isVerifying}>
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Waiting for connection...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open WhatsApp
                    </>
                  )}
                </Button>

                {isVerifying && (
                  <p className="text-sm text-center text-gray-500">
                    Send any message to the bot to verify your number
                  </p>
                )}
              </>
            ) : (
              <div className="text-center py-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-lg font-medium text-green-600">WhatsApp Connected!</p>
                <p className="text-sm text-gray-500 mt-2">
                  You can now send photos directly via WhatsApp
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push("/onboarding/brand")}
                disabled={isLoading || isVerifying}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              {verified ? (
                <Button
                  className="flex-1"
                  onClick={completeOnboarding}
                  disabled={isLoading}
                >
                  {isLoading ? "Completing..." : "Go to Dashboard"}
                </Button>
              ) : (
                <Button
                  className="flex-1"
                  variant="outline"
                  onClick={skipWhatsApp}
                  disabled={isLoading || isVerifying}
                >
                  {isLoading ? "Completing..." : "Skip for now"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
