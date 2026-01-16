"use client";

import { useState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PlusIcon, Building2 } from "lucide-react";

export interface BrandProfile {
  id: string;
  name: string;
  businessName: string | null;
  isDefault: boolean;
  _count?: {
    connectedAccounts: number;
  };
}

interface ProfileSelectorProps {
  value?: string;
  onChange: (profileId: string) => void;
  onAddProfile?: () => void;
  showAddButton?: boolean;
  disabled?: boolean;
  className?: string;
  profiles?: BrandProfile[];
  maxProfiles?: number;
  size?: "sm" | "default";
}

export function ProfileSelector({
  value,
  onChange,
  onAddProfile,
  showAddButton = true,
  disabled = false,
  className,
  profiles: externalProfiles,
  maxProfiles: externalMaxProfiles,
  size = "default",
}: ProfileSelectorProps) {
  const [profiles, setProfiles] = useState<BrandProfile[]>(externalProfiles || []);
  const [maxProfiles, setMaxProfiles] = useState<number>(externalMaxProfiles || 3);
  const [loading, setLoading] = useState(!externalProfiles);

  useEffect(() => {
    if (externalProfiles) {
      setProfiles(externalProfiles);
      return;
    }

    async function fetchProfiles() {
      try {
        const res = await fetch("/api/brand");
        if (res.ok) {
          const data = await res.json();
          setProfiles(data.profiles || []);
          setMaxProfiles(data.maxProfiles || 3);
        }
      } catch (error) {
        console.error("Failed to fetch profiles:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchProfiles();
  }, [externalProfiles]);

  useEffect(() => {
    if (externalMaxProfiles) {
      setMaxProfiles(externalMaxProfiles);
    }
  }, [externalMaxProfiles]);

  // Auto-select default profile if no value is provided
  useEffect(() => {
    if (!value && profiles.length > 0 && !loading) {
      const defaultProfile = profiles.find((p) => p.isDefault) || profiles[0];
      onChange(defaultProfile.id);
    }
  }, [value, profiles, loading, onChange]);

  const selectedProfile = profiles.find((p) => p.id === value);
  const canAddProfile = profiles.length < maxProfiles;

  if (loading) {
    return (
      <div className={`h-9 animate-pulse bg-muted rounded-md ${className || ""}`} />
    );
  }

  if (profiles.length === 0) {
    return (
      <Button
        variant="outline"
        onClick={onAddProfile}
        disabled={disabled}
        className={className}
      >
        <PlusIcon className="size-4 mr-2" />
        Create Profile
      </Button>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className || ""}`}>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger size={size} className="min-w-[180px]">
          <SelectValue placeholder="Select profile">
            {selectedProfile && (
              <span className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" />
                <span className="truncate">
                  {selectedProfile.name || selectedProfile.businessName || "Unnamed Profile"}
                </span>
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {profiles.map((profile) => (
            <SelectItem key={profile.id} value={profile.id}>
              <span className="flex items-center gap-2">
                <Building2 className="size-4 text-muted-foreground" />
                <span className="flex flex-col">
                  <span>{profile.name || profile.businessName || "Unnamed Profile"}</span>
                  {profile._count?.connectedAccounts !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {profile._count.connectedAccounts} account{profile._count.connectedAccounts !== 1 ? "s" : ""} connected
                    </span>
                  )}
                </span>
                {profile.isDefault && (
                  <span className="ml-auto text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                    Default
                  </span>
                )}
              </span>
            </SelectItem>
          ))}
          {showAddButton && onAddProfile && (
            <>
              <SelectSeparator />
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onAddProfile();
                }}
                disabled={!canAddProfile}
                className="relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 px-2 text-sm outline-none select-none hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                <PlusIcon className="size-4" />
                <span>Add Profile</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {profiles.length}/{maxProfiles}
                </span>
              </button>
            </>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

// Compact version for use in headers/toolbars
export function ProfileSelectorCompact({
  value,
  onChange,
  profiles,
  disabled = false,
  className,
}: {
  value?: string;
  onChange: (profileId: string) => void;
  profiles: BrandProfile[];
  disabled?: boolean;
  className?: string;
}) {
  const selectedProfile = profiles.find((p) => p.id === value);

  if (profiles.length <= 1) {
    return null; // Don't show selector if only one profile
  }

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger size="sm" className={`w-auto ${className || ""}`}>
        <SelectValue>
          {selectedProfile && (
            <span className="flex items-center gap-1.5">
              <Building2 className="size-3.5 text-muted-foreground" />
              <span className="truncate max-w-[120px]">
                {selectedProfile.name || selectedProfile.businessName || "Profile"}
              </span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {profiles.map((profile) => (
          <SelectItem key={profile.id} value={profile.id}>
            {profile.name || profile.businessName || "Unnamed Profile"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
