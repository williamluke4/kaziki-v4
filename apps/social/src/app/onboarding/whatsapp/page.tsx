"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// This page is deprecated - redirect to dashboard
export default function OnboardingWhatsAppRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-gray-500">Redirecting...</p>
    </div>
  );
}
