"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { CheckCircle2, ChevronDown, ChevronUp, Link2 } from "lucide-react";

interface LinkedTasksUser {
  id: string;
  email: string;
  name: string;
  organisationId: string;
  organisationName: string;
}

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Account linking state
  const [linkMode, setLinkMode] = useState(false);
  const [tasksEmail, setTasksEmail] = useState("");
  const [tasksPassword, setTasksPassword] = useState("");
  const [linkedTasksUser, setLinkedTasksUser] = useState<LinkedTasksUser | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerifyTasksAccount = async () => {
    if (!tasksEmail || !tasksPassword) {
      toast.error("Please enter your Tasks email and password");
      return;
    }

    setVerifying(true);
    try {
      const response = await fetch("/api/auth/verify-tasks-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: tasksEmail, password: tasksPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Invalid credentials");
      }

      setLinkedTasksUser(data.user);
      // Pre-fill the email if not already set
      if (!email) {
        setEmail(data.user.email);
      }
      toast.success(`Verified! Your account will be linked to ${data.user.organisationName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to verify account");
      setLinkedTasksUser(null);
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);

    try {
      // Create the user (with optional linking data)
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          // Include linked Tasks user info if verified
          ...(linkedTasksUser && {
            linkedTasksUserId: linkedTasksUser.id,
            linkedTasksOrgId: linkedTasksUser.organisationId,
          }),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      // Sign in the user
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Account created! Let's set up your profile.");
        router.push("/onboarding");
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Link href="/" className="text-2xl font-bold text-gray-900 mb-2 block">
            Kaziki<span className="text-blue-600">Social</span>
          </Link>
          <CardTitle>Create your account</CardTitle>
          <CardDescription>Start creating social media posts in seconds</CardDescription>
          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
            <p className="text-green-800 font-medium">$5 free credits to start</p>
            <p className="text-green-600 text-sm">~25 cents per post • No credit card required</p>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {/* Link Tasks Account Section */}
            <div className="border rounded-lg">
              <button
                type="button"
                onClick={() => setLinkMode(!linkMode)}
                className="w-full px-4 py-3 flex items-center justify-between text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                <span className="flex items-center gap-2">
                  <Link2 className="w-4 h-4" />
                  Already have a Kaziki Tasks account?
                </span>
                {linkMode ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {linkMode && (
                <div className="px-4 pb-4 space-y-3 border-t">
                  {linkedTasksUser ? (
                    <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="text-green-800 font-medium text-sm">
                          Linked to {linkedTasksUser.organisationName}
                        </p>
                        <p className="text-green-600 text-xs">{linkedTasksUser.email}</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-gray-500 mt-3">
                        Link your accounts to share credits and manage both from one place.
                      </p>
                      <div className="space-y-2">
                        <Label htmlFor="tasksEmail" className="text-xs">Tasks Email</Label>
                        <Input
                          id="tasksEmail"
                          type="email"
                          placeholder="Your Tasks account email"
                          value={tasksEmail}
                          onChange={(e) => setTasksEmail(e.target.value)}
                          disabled={verifying}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="tasksPassword" className="text-xs">Tasks Password</Label>
                        <Input
                          id="tasksPassword"
                          type="password"
                          placeholder="Your Tasks account password"
                          value={tasksPassword}
                          onChange={(e) => setTasksPassword(e.target.value)}
                          disabled={verifying}
                          className="h-9"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleVerifyTasksAccount}
                        disabled={verifying}
                        className="w-full"
                      >
                        {verifying ? "Verifying..." : "Verify & Link"}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-600">Already have an account? </span>
            <Link href="/login" className="text-blue-600 hover:underline font-medium">
              Sign in
            </Link>
          </div>

          <p className="mt-4 text-xs text-center text-gray-500">
            By signing up, you agree to our{" "}
            <Link href="/terms" className="underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
