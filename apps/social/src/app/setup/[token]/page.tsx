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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-gray-500">Redirecting to login...</p>
    </div>
  );
}
