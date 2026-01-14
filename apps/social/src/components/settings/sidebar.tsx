"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Palette, Share2, CreditCard } from "lucide-react";

const settingsLinks = [
  { href: "/settings/brand", label: "Brand", icon: Palette },
  { href: "/settings/accounts", label: "Connected Accounts", icon: Share2 },
  { href: "/settings/billing", label: "Billing & Credits", icon: CreditCard },
];

export function SettingsSidebar() {
  const pathname = usePathname();

  return (
    <nav className="w-64 flex-shrink-0">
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
  );
}
