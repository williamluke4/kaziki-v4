import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-muted">
      {/* Admin Nav */}
      <nav className="bg-foreground border-b">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link href="/admin" className="text-xl font-bold text-background">
                Kaziki<span className="text-blue-400 dark:text-blue-300">Admin</span>
              </Link>
              <div className="flex gap-4 text-sm text-background">
                <Link href="/admin" className="hover:text-blue-300">
                  Dashboard
                </Link>
                <Link href="/admin/users" className="hover:text-blue-300">
                  Users
                </Link>
                <Link href="/admin/prompts" className="hover:text-blue-300">
                  Prompts
                </Link>
                <Link href="/admin/settings" className="hover:text-blue-300">
                  Settings
                </Link>
              </div>
            </div>
            <Link href="/dashboard" className="text-sm text-background hover:text-blue-300">
              Back to App
            </Link>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
