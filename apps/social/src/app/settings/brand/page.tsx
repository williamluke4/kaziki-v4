"use client";

import { useState, useEffect, useCallback } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Loader2, X, Plus, Building2, Star, Trash2 } from "lucide-react";

interface BrandProfileData {
  id: string;
  name: string;
  isDefault: boolean;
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
  _count?: {
    connectedAccounts: number;
    posts: number;
  };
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

const emptyProfile: Omit<BrandProfileData, "id" | "_count"> = {
  name: "",
  isDefault: false,
  businessName: "",
  description: "",
  location: "",
  industry: "",
  website: "",
  primaryTone: "broadly_appealing",
  toneModifiers: [],
  languages: ["english"],
  languageStyle: "single",
  logoUrl: "",
  brandColors: [],
  noGoTopics: [],
  learnedPhrases: [],
  learnedHashtags: [],
  emojiStyle: "minimal",
};

export default function BrandSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profiles, setProfiles] = useState<BrandProfileData[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [maxProfiles, setMaxProfiles] = useState(3);
  const [showNewProfileDialog, setShowNewProfileDialog] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [deleteDialogProfile, setDeleteDialogProfile] = useState<BrandProfileData | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const selectedProfile = profiles.find((p) => p.id === selectedProfileId);

  const fetchProfiles = useCallback(async () => {
    try {
      const response = await fetch("/api/brand");
      if (response.ok) {
        const data = await response.json();
        setProfiles(data.profiles || []);
        setMaxProfiles(data.maxProfiles || 3);

        // Select default profile if none selected
        if (!selectedProfileId && data.profiles?.length > 0) {
          const defaultProfile = data.profiles.find((p: BrandProfileData) => p.isDefault) || data.profiles[0];
          setSelectedProfileId(defaultProfile.id);
        }
      }
    } catch {
      toast.error("Failed to load brand profiles");
    } finally {
      setIsLoading(false);
    }
  }, [selectedProfileId]);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const updateProfile = (updates: Partial<BrandProfileData>) => {
    if (!selectedProfileId) return;
    setProfiles((prev) =>
      prev.map((p) => (p.id === selectedProfileId ? { ...p, ...updates } : p))
    );
  };

  const saveProfile = async () => {
    if (!selectedProfile) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/brand/${selectedProfile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedProfile),
      });

      if (!response.ok) throw new Error("Failed to save");
      toast.success("Profile saved");
    } catch {
      toast.error("Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const createProfile = async () => {
    if (!newProfileName.trim()) {
      toast.error("Please enter a profile name");
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch("/api/brand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newProfileName.trim() }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create profile");
      }

      const data = await response.json();
      setProfiles((prev) => [...prev, data]);
      setSelectedProfileId(data.id);
      setShowNewProfileDialog(false);
      setNewProfileName("");
      toast.success("Profile created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create profile");
    } finally {
      setIsCreating(false);
    }
  };

  const deleteProfile = async () => {
    if (!deleteDialogProfile) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/brand/${deleteDialogProfile.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete profile");
      }

      // Remove from list and select another profile
      const remaining = profiles.filter((p) => p.id !== deleteDialogProfile.id);
      setProfiles(remaining);
      if (selectedProfileId === deleteDialogProfile.id && remaining.length > 0) {
        const newDefault = remaining.find((p) => p.isDefault) || remaining[0];
        setSelectedProfileId(newDefault.id);
      }

      setDeleteDialogProfile(null);
      toast.success("Profile deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete profile");
    } finally {
      setIsDeleting(false);
    }
  };

  const setAsDefault = async (profileId: string) => {
    try {
      const response = await fetch(`/api/brand/${profileId}/set-default`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to set default");

      // Update local state
      setProfiles((prev) =>
        prev.map((p) => ({ ...p, isDefault: p.id === profileId }))
      );
      toast.success("Default profile updated");
    } catch {
      toast.error("Failed to set default profile");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Brand Profiles</h1>
          <p className="text-muted-foreground">
            Manage your brand profiles ({profiles.length} of {maxProfiles})
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowNewProfileDialog(true)}
            disabled={profiles.length >= maxProfiles}
          >
            <Plus className="w-4 h-4 mr-2" />
            New Profile
          </Button>
          {selectedProfile && (
            <Button onClick={saveProfile} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </div>
      </div>

      {/* Profile Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((profile) => (
          <Card
            key={profile.id}
            className={`cursor-pointer transition-all ${
              selectedProfileId === profile.id
                ? "ring-2 ring-blue-600 bg-blue-50/50"
                : "hover:border-gray-300"
            }`}
            onClick={() => setSelectedProfileId(profile.id)}
          >
            <CardContent className="pt-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium flex items-center gap-2">
                      {profile.name || profile.businessName || "Unnamed Profile"}
                      {profile.isDefault && (
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {profile.industry || "No industry set"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
                <span>{profile._count?.connectedAccounts || 0} accounts</span>
                <span>{profile._count?.posts || 0} posts</span>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Add Profile Card */}
        {profiles.length < maxProfiles && (
          <Card
            className="cursor-pointer border-dashed hover:border-gray-400 transition-all"
            onClick={() => setShowNewProfileDialog(true)}
          >
            <CardContent className="pt-4 flex flex-col items-center justify-center h-full min-h-[100px] text-muted-foreground">
              <Plus className="w-8 h-8 mb-2" />
              <p>Add Profile</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Selected Profile Editor */}
      {selectedProfile && (
        <>
          <div className="flex items-center justify-between border-t pt-6">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              Editing: {selectedProfile.name || selectedProfile.businessName || "Unnamed Profile"}
              {selectedProfile.isDefault && (
                <Badge variant="secondary">Default</Badge>
              )}
            </h2>
            <div className="flex gap-2">
              {!selectedProfile.isDefault && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAsDefault(selectedProfile.id)}
                >
                  <Star className="w-4 h-4 mr-1" />
                  Set as Default
                </Button>
              )}
              {profiles.length > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteDialogProfile(selectedProfile)}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              )}
            </div>
          </div>

          <Tabs defaultValue="identity" className="space-y-6">
            <div className="-mx-4 px-4 overflow-x-auto">
              <TabsList className="w-full inline-flex md:grid md:grid-cols-5 gap-1 p-1 min-w-max md:min-w-0">
                <TabsTrigger value="identity" className="flex-shrink-0">Identity</TabsTrigger>
                <TabsTrigger value="voice" className="flex-shrink-0">Voice & Tone</TabsTrigger>
                <TabsTrigger value="assets" className="flex-shrink-0">Assets</TabsTrigger>
                <TabsTrigger value="patterns" className="flex-shrink-0">Patterns</TabsTrigger>
                <TabsTrigger value="constraints" className="flex-shrink-0">Constraints</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="identity">
              <Card>
                <CardHeader>
                  <CardTitle>Business Identity</CardTitle>
                  <CardDescription>Basic information about this brand</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Profile Name</Label>
                      <Input
                        id="name"
                        value={selectedProfile.name}
                        onChange={(e) => updateProfile({ name: e.target.value })}
                        placeholder="e.g., My Coffee Shop"
                      />
                      <p className="text-xs text-muted-foreground">Internal name to identify this profile</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="businessName">Business Name</Label>
                      <Input
                        id="businessName"
                        value={selectedProfile.businessName}
                        onChange={(e) => updateProfile({ businessName: e.target.value })}
                        placeholder="e.g., The Coffee House"
                      />
                      <p className="text-xs text-muted-foreground">Public name used in posts</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry</Label>
                    <Select
                      value={INDUSTRIES.includes(selectedProfile.industry) ? selectedProfile.industry : "Other"}
                      onValueChange={(value) => {
                        if (value === "Other") {
                          // Keep existing custom value or clear it
                          if (INDUSTRIES.includes(selectedProfile.industry)) {
                            updateProfile({ industry: "" });
                          }
                        } else {
                          updateProfile({ industry: value });
                        }
                      }}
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
                    {/* Show custom input when "Other" is selected or industry is not in predefined list */}
                    {(!INDUSTRIES.includes(selectedProfile.industry) || selectedProfile.industry === "Other" || selectedProfile.industry === "") && (
                      <Input
                        placeholder="Enter your industry..."
                        value={selectedProfile.industry === "Other" ? "" : selectedProfile.industry}
                        onChange={(e) => updateProfile({ industry: e.target.value })}
                        className="mt-2"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={selectedProfile.description}
                      onChange={(e) => updateProfile({ description: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        value={selectedProfile.location}
                        onChange={(e) => updateProfile({ location: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        value={selectedProfile.website}
                        onChange={(e) => updateProfile({ website: e.target.value })}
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
                  <CardDescription>How should content for this brand sound?</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <Label>Primary Tone</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {TONES.map((tone) => (
                        <div
                          key={tone.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedProfile.primaryTone === tone.id
                              ? "border-blue-600 bg-blue-50"
                              : "hover:border-gray-300"
                          }`}
                          onClick={() => updateProfile({ primaryTone: tone.id })}
                        >
                          <p className="font-medium">{tone.name}</p>
                          <p className="text-sm text-muted-foreground mt-1">{tone.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Emoji Style</Label>
                    <Select
                      value={selectedProfile.emojiStyle}
                      onValueChange={(value) => updateProfile({ emojiStyle: value })}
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
                  <CardDescription>Visual elements of this brand</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="logoUrl">Logo URL</Label>
                    <Input
                      id="logoUrl"
                      value={selectedProfile.logoUrl}
                      onChange={(e) => updateProfile({ logoUrl: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Brand Colors</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedProfile.brandColors.map((color, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 bg-muted rounded px-2 py-1"
                        >
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-sm">{color}</span>
                          <button
                            onClick={() =>
                              updateProfile({
                                brandColors: selectedProfile.brandColors.filter(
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
                              updateProfile({
                                brandColors: [...selectedProfile.brandColors, value],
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
                    Phrases and hashtags we&apos;ve learned from this brand&apos;s content
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>Phrases You Use</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedProfile.learnedPhrases.map((phrase, index) => (
                        <Badge key={index} variant="secondary">
                          {phrase}
                          <button
                            className="ml-1"
                            onClick={() =>
                              updateProfile({
                                learnedPhrases: selectedProfile.learnedPhrases.filter(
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
                      {selectedProfile.learnedHashtags.map((tag, index) => (
                        <Badge key={index} variant="outline">
                          #{tag}
                          <button
                            className="ml-1"
                            onClick={() =>
                              updateProfile({
                                learnedHashtags: selectedProfile.learnedHashtags.filter(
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
                  <CardDescription>Topics and content to avoid for this brand</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>No-Go Topics</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedProfile.noGoTopics.map((topic, index) => (
                        <Badge key={index} variant="destructive">
                          {topic}
                          <button
                            className="ml-1"
                            onClick={() =>
                              updateProfile({
                                noGoTopics: selectedProfile.noGoTopics.filter(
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
                            updateProfile({
                              noGoTopics: [...selectedProfile.noGoTopics, value],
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
        </>
      )}

      {/* New Profile Dialog */}
      <Dialog open={showNewProfileDialog} onOpenChange={setShowNewProfileDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Brand Profile</DialogTitle>
            <DialogDescription>
              Add another brand profile to manage multiple businesses from one account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newProfileName">Profile Name</Label>
              <Input
                id="newProfileName"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="e.g., My Coffee Shop"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    createProfile();
                  }
                }}
              />
              <p className="text-sm text-muted-foreground">
                Give this profile a name to help you identify it.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewProfileDialog(false)}>
              Cancel
            </Button>
            <Button onClick={createProfile} disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Profile"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteDialogProfile} onOpenChange={() => setDeleteDialogProfile(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Profile</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteDialogProfile?.name || deleteDialogProfile?.businessName}&quot;?
              {(deleteDialogProfile?._count?.posts || 0) > 0 && (
                <span className="block mt-2 text-red-600 dark:text-red-400">
                  Warning: This profile has {deleteDialogProfile?._count?.posts} posts associated with it.
                </span>
              )}
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteProfile}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? "Deleting..." : "Delete Profile"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
