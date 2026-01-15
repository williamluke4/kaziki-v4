"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";

interface BrandProfile {
  businessName: string;
  description: string;
  location: string;
  industry: string;
  website: string;
  primaryTone: string;
  toneModifiers: string[];
  languages: string[];
  languageStyle: string;
  logoUrl: string;
  brandColors: string[];
  noGoTopics: string[];
  learnedPhrases: string[];
  learnedHashtags: string[];
  emojiStyle: string;
}

const INDUSTRIES = [
  "Restaurant / Cafe",
  "Hotel / Hospitality",
  "Retail / Shop",
  "Fitness / Gym",
  "Salon / Spa",
  "Real Estate",
  "Professional Services",
  "Healthcare",
  "Education",
  "Events / Entertainment",
  "Other",
];

const TONES = [
  { id: "warm_authority", name: "Warm Authority", desc: "Confident, approachable expert" },
  { id: "playful_energy", name: "Playful Energy", desc: "Fun, energetic, youthful" },
  { id: "quiet_luxury", name: "Quiet Luxury", desc: "Understated elegance" },
  { id: "understated_modest", name: "Understated & Modest", desc: "Humble, genuine, no-hype" },
  { id: "broadly_appealing", name: "Broadly Appealing", desc: "Friendly and universal" },
];

export default function BrandSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState<BrandProfile>({
    businessName: "",
    description: "",
    location: "",
    industry: "",
    website: "",
    primaryTone: "",
    toneModifiers: [],
    languages: ["english"],
    languageStyle: "single",
    logoUrl: "",
    brandColors: [],
    noGoTopics: [],
    learnedPhrases: [],
    learnedHashtags: [],
    emojiStyle: "minimal",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await fetch("/api/brand");
      if (response.ok) {
        const data = await response.json();
        setProfile((prev) => ({ ...prev, ...data }));
      }
    } catch {
      toast.error("Failed to load brand profile");
    } finally {
      setIsLoading(false);
    }
  };

  const saveProfile = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/brand", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });

      if (!response.ok) throw new Error("Failed to save");
      toast.success("Brand profile saved");
    } catch {
      toast.error("Failed to save brand profile");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Brand Settings</h1>
          <p className="text-gray-500">Configure how AI generates content for your brand</p>
        </div>
        <Button onClick={saveProfile} disabled={isSaving} className="w-full sm:w-auto">
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Tabs defaultValue="identity" className="space-y-6">
        <TabsList className="w-full flex overflow-x-auto md:grid md:grid-cols-5 gap-1 p-1">
          <TabsTrigger value="identity" className="flex-shrink-0">Identity</TabsTrigger>
          <TabsTrigger value="voice" className="flex-shrink-0">Voice & Tone</TabsTrigger>
          <TabsTrigger value="assets" className="flex-shrink-0">Assets</TabsTrigger>
          <TabsTrigger value="patterns" className="flex-shrink-0">Patterns</TabsTrigger>
          <TabsTrigger value="constraints" className="flex-shrink-0">Constraints</TabsTrigger>
        </TabsList>

        <TabsContent value="identity">
          <Card>
            <CardHeader>
              <CardTitle>Business Identity</CardTitle>
              <CardDescription>Basic information about your business</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input
                    id="businessName"
                    value={profile.businessName}
                    onChange={(e) =>
                      setProfile({ ...profile, businessName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Select
                    value={profile.industry}
                    onValueChange={(value) =>
                      setProfile({ ...profile, industry: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRIES.map((industry) => (
                        <SelectItem key={industry} value={industry}>
                          {industry}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={profile.description}
                  onChange={(e) =>
                    setProfile({ ...profile, description: e.target.value })
                  }
                  rows={3}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={profile.location}
                    onChange={(e) =>
                      setProfile({ ...profile, location: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={profile.website}
                    onChange={(e) =>
                      setProfile({ ...profile, website: e.target.value })
                    }
                    placeholder="https://"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="voice">
          <Card>
            <CardHeader>
              <CardTitle>Voice & Tone</CardTitle>
              <CardDescription>How should your content sound?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>Primary Tone</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {TONES.map((tone) => (
                    <div
                      key={tone.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        profile.primaryTone === tone.id
                          ? "border-blue-600 bg-blue-50"
                          : "hover:border-gray-300"
                      }`}
                      onClick={() => setProfile({ ...profile, primaryTone: tone.id })}
                    >
                      <p className="font-medium">{tone.name}</p>
                      <p className="text-sm text-gray-500 mt-1">{tone.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Emoji Style</Label>
                <Select
                  value={profile.emojiStyle}
                  onValueChange={(value) =>
                    setProfile({ ...profile, emojiStyle: value })
                  }
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minimal">Minimal</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="expressive">Expressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assets">
          <Card>
            <CardHeader>
              <CardTitle>Brand Assets</CardTitle>
              <CardDescription>Visual elements of your brand</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <Input
                  id="logoUrl"
                  value={profile.logoUrl}
                  onChange={(e) =>
                    setProfile({ ...profile, logoUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>

              <div className="space-y-2">
                <Label>Brand Colors</Label>
                <div className="flex flex-wrap gap-2">
                  {profile.brandColors.map((color, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 bg-gray-100 rounded px-2 py-1"
                    >
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm">{color}</span>
                      <button
                        onClick={() =>
                          setProfile({
                            ...profile,
                            brandColors: profile.brandColors.filter(
                              (_, i) => i !== index
                            ),
                          })
                        }
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <Input
                    type="text"
                    placeholder="#000000"
                    className="w-32"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const value = (e.target as HTMLInputElement).value;
                        if (value.match(/^#[0-9A-Fa-f]{6}$/)) {
                          setProfile({
                            ...profile,
                            brandColors: [...profile.brandColors, value],
                          });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns">
          <Card>
            <CardHeader>
              <CardTitle>Learned Patterns</CardTitle>
              <CardDescription>
                Phrases and hashtags we&apos;ve learned from your content
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Phrases You Use</Label>
                <div className="flex flex-wrap gap-2">
                  {profile.learnedPhrases.map((phrase, index) => (
                    <Badge key={index} variant="secondary">
                      {phrase}
                      <button
                        className="ml-1"
                        onClick={() =>
                          setProfile({
                            ...profile,
                            learnedPhrases: profile.learnedPhrases.filter(
                              (_, i) => i !== index
                            ),
                          })
                        }
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Effective Hashtags</Label>
                <div className="flex flex-wrap gap-2">
                  {profile.learnedHashtags.map((tag, index) => (
                    <Badge key={index} variant="outline">
                      #{tag}
                      <button
                        className="ml-1"
                        onClick={() =>
                          setProfile({
                            ...profile,
                            learnedHashtags: profile.learnedHashtags.filter(
                              (_, i) => i !== index
                            ),
                          })
                        }
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="constraints">
          <Card>
            <CardHeader>
              <CardTitle>Constraints</CardTitle>
              <CardDescription>Topics and content to avoid</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>No-Go Topics</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {profile.noGoTopics.map((topic, index) => (
                    <Badge key={index} variant="destructive">
                      {topic}
                      <button
                        className="ml-1"
                        onClick={() =>
                          setProfile({
                            ...profile,
                            noGoTopics: profile.noGoTopics.filter(
                              (_, i) => i !== index
                            ),
                          })
                        }
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <Input
                  placeholder="Add a topic to avoid..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const value = (e.target as HTMLInputElement).value.trim();
                      if (value) {
                        setProfile({
                          ...profile,
                          noGoTopics: [...profile.noGoTopics, value],
                        });
                        (e.target as HTMLInputElement).value = "";
                      }
                    }
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
