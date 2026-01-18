"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Palette, ChevronRight, ChevronLeft } from "lucide-react";
import { TONE_OPTIONS, TONE_MODIFIERS } from "@/lib/tones";

export default function OnboardingStep3() {
  const router = useRouter();
  const { update } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [primaryTone, setPrimaryTone] = useState<string>("");
  const [toneModifiers, setToneModifiers] = useState<string[]>([]);
  const [noGoTopics, setNoGoTopics] = useState("");

  const toggleModifier = (id: string) => {
    if (toneModifiers.includes(id)) {
      setToneModifiers(toneModifiers.filter((m) => m !== id));
    } else if (toneModifiers.length < 2) {
      setToneModifiers([...toneModifiers, id]);
    } else {
      toast.error("Maximum 2 modifiers allowed");
    }
  };

  const handleSubmit = async () => {
    if (!primaryTone) {
      toast.error("Please select a tone");
      return;
    }

    setIsLoading(true);
    try {
      // Save brand settings
      await fetch("/api/brand", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryTone,
          toneModifiers,
          noGoTopics: noGoTopics
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      // Complete onboarding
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
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-xl mx-auto">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Step 3 of 3</span>
            <span>Brand Voice</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div className="h-2 bg-blue-600 rounded-full w-full"></div>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Palette className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Define your brand voice</CardTitle>
            <CardDescription>
              This helps us write posts that sound like you (or skip to let us handle it)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Primary Tone */}
            <div className="space-y-3">
              <Label className="text-base font-medium">Primary Tone *</Label>
              <div className="grid gap-3">
                {TONE_OPTIONS.map((tone) => (
                  <div
                    key={tone.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      primaryTone === tone.id
                        ? "border-blue-600 bg-blue-50"
                        : "hover:border-gray-300"
                    }`}
                    onClick={() => setPrimaryTone(tone.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          primaryTone === tone.id
                            ? "border-blue-600 bg-blue-600"
                            : "border-gray-300"
                        }`}
                        style={{ minWidth: "20px", minHeight: "20px" }}
                      >
                        {primaryTone === tone.id && (
                          <div className="w-2 h-2 bg-background rounded-full" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{tone.name}</p>
                        <p className="text-sm text-muted-foreground">{tone.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tone Modifiers */}
            {primaryTone && primaryTone !== "broadly_appealing" && (
              <div className="space-y-3">
                <Label className="text-base font-medium">
                  Tone Modifiers (optional, max 2)
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  {TONE_MODIFIERS.map((modifier) => (
                    <div
                      key={modifier.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        toneModifiers.includes(modifier.id)
                          ? "border-blue-600 bg-blue-50"
                          : "hover:border-gray-300"
                      }`}
                      onClick={() => toggleModifier(modifier.id)}
                    >
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={toneModifiers.includes(modifier.id)}
                          className="mt-0.5"
                        />
                        <div>
                          <p className="font-medium text-sm">{modifier.name}</p>
                          <p className="text-xs text-muted-foreground">{modifier.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No-go topics */}
            {primaryTone && primaryTone !== "broadly_appealing" && (
              <div className="space-y-2">
                <Label htmlFor="noGoTopics">Topics to avoid (optional)</Label>
                <Textarea
                  id="noGoTopics"
                  placeholder="e.g., politics, competitors, pricing details"
                  value={noGoTopics}
                  onChange={(e) => setNoGoTopics(e.target.value)}
                  rows={2}
                />
                <p className="text-xs text-muted-foreground">
                  Comma-separated list of topics we should never mention
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => router.push("/onboarding/socials")}
                disabled={isLoading}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={isLoading || !primaryTone}
              >
                {isLoading ? "Saving..." : "Complete Setup"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
