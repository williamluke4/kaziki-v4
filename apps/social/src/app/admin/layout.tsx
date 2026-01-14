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
    <div className="min-h-screen bg-gray-100">
      {/* Admin Nav */}
      <nav className="bg-gray-900 text-white">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link href="/admin" className="text-xl font-bold">
                Kaziki<span className="text-blue-400">Admin</span>
              </Link>
              <div className="flex gap-4 text-sm">
                <Link href="/admin" className="hover:text-blue-400">
                  Dashboard
                </Link>
                <Link href="/admin/users" className="hover:text-blue-400">
                  Users
                </Link>
                <Link href="/admin/prompts" className="hover:text-blue-400">
                  Prompts
                </Link>
                <Link href="/admin/settings" className="hover:text-blue-400">
                  Settings
                </Link>
              </div>
            </div>
            <Link href="/dashboard" className="text-sm hover:text-blue-400">
              Back to App
            </Link>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
