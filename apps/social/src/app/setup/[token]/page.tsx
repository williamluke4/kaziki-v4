"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// WhatsApp setup flow is currently disabled - redirect to login
export default function SetupRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <p className="text-muted-foreground">Redirecting to login...</p>
    </div>
  );
}
