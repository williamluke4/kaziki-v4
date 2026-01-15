import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DashboardNav } from "@/components/dashboard/nav";
import { SettingsSidebar } from "@/components/settings/sidebar";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNav user={session.user} />
      <div className="container mx-auto px-4 py-6 md:py-8">
        {/* Mobile: Stacked layout */}
        <div className="md:hidden">
          <SettingsSidebar />
          <div>{children}</div>
        </div>
        {/* Desktop: Side-by-side layout */}
        <div className="hidden md:flex gap-8">
          <SettingsSidebar />
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
