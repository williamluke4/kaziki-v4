"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Menu, Plus, ListTodo, Settings, LogOut, User, CreditCard, ClipboardCheck } from "lucide-react";

interface DashboardNavProps {
  user: {
    name?: string | null;
    email: string;
  };
}

export function DashboardNav({ user }: DashboardNavProps) {
  const pathname = usePathname();
  const [hasTasksAccount, setHasTasksAccount] = useState(false);

  useEffect(() => {
    fetch("/api/auth/linked-apps")
      .then((res) => res.json())
      .then((data) => {
        if (data.hasTasksAccount) {
          setHasTasksAccount(true);
        }
      })
      .catch(() => {
        // Silently fail - don't show switch app option
      });
  }, []);

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : user.email[0].toUpperCase();

  return (
    <nav className="border-b bg-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Hamburger Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem asChild>
                <Link href="/dashboard" className={`cursor-pointer ${pathname === "/dashboard" ? "bg-slate-100" : ""}`}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Post
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/queue" className={`cursor-pointer ${pathname === "/dashboard/queue" ? "bg-slate-100" : ""}`}>
                  <ListTodo className="w-4 h-4 mr-2" />
                  Posts
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings/brand" className="cursor-pointer">
                  <User className="w-4 h-4 mr-2" />
                  Brand Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings/accounts" className="cursor-pointer">
                  <Settings className="w-4 h-4 mr-2" />
                  Connected Accounts
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings/billing" className="cursor-pointer">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Billing & Credits
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Logo */}
          <Link href="/" className="text-xl font-bold text-gray-900">
            Kaziki<span className="text-blue-600">Social</span>
          </Link>

          {/* User Avatar with Sign Out */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-blue-100 text-blue-600 text-sm">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">{user.name || "User"}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              {hasTasksAccount && (
                <>
                  <DropdownMenuSeparator />
                  <div className="px-2 py-1.5">
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Switch App</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <a href="https://tasks.kaziki.app/dashboard" className="cursor-pointer">
                      <ClipboardCheck className="w-4 h-4 mr-2 text-blue-600" />
                      Kaziki Tasks
                    </a>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}
