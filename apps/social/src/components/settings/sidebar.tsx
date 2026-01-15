"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Palette, Share2, CreditCard } from "lucide-react";

const settingsLinks = [
  { href: "/settings/brand", label: "Brand", shortLabel: "Brand", icon: Palette },
  { href: "/settings/accounts", label: "Connected Accounts", shortLabel: "Accounts", icon: Share2 },
  { href: "/settings/billing", label: "Billing & Credits", shortLabel: "Billing", icon: CreditCard },
];

export function SettingsSidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile: Horizontal tabs */}
      <nav className="md:hidden mb-6">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {settingsLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={isActive ? "secondary" : "outline"}
                  size="sm"
                  className="flex-shrink-0 gap-1.5"
                >
                  <Icon className="w-4 h-4" />
                  {link.shortLabel}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop: Vertical sidebar */}
      <nav className="hidden md:block w-64 flex-shrink-0">
        <h2 className="font-semibold text-lg mb-4">Settings</h2>
        <div className="space-y-1">
          {settingsLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className="w-full justify-start gap-2"
                >
                  <Icon className="w-4 h-4" />
                  {link.label}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
