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

type SignupMode = "choose" | "email" | "tasks";

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [signupMode, setSignupMode] = useState<SignupMode>("choose");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Tasks login state
  const [tasksEmail, setTasksEmail] = useState("");
  const [tasksPassword, setTasksPassword] = useState("");

  const handleTasksLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tasksEmail || !tasksPassword) {
      toast.error("Please enter your Tasks email and password");
      return;
    }

    setIsLoading(true);
    try {
      // First, verify credentials and create/link user
      const response = await fetch("/api/auth/login-with-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: tasksEmail,
          password: tasksPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Login failed");
        setIsLoading(false);
        return;
      }

      // Now sign in with NextAuth using the cross-app token
      const result = await signIn("credentials", {
        email: data.email,
        password: "__CROSSAPP_TOKEN_AUTH__",
        redirect: false,
      });

      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Account created!");
        router.push(data.redirect || "/dashboard");
        router.refresh();
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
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
      // Create the user
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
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

  // Choose mode - two options
  if (signupMode === "choose") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Link href="/" className="text-2xl font-bold text-foreground mb-2 block">
              Kaziki<span className="text-blue-600 dark:text-blue-400">Social</span>
            </Link>
            <div className="mt-2 p-3 bg-green-50 rounded-lg border border-green-200">
              <p className="text-green-800 dark:text-green-400 font-medium">$5 free credits to start</p>
              <p className="text-green-600 dark:text-green-400 text-sm">~25 cents per post • No credit card required</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => setSignupMode("email")}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              size="lg"
            >
              Create a new account
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => setSignupMode("tasks")}
              className="w-full"
              size="lg"
            >
              Sign in with Kaziki Tasks
            </Button>

            <div className="text-center text-sm">
              <span className="text-muted-foreground">Already have an account? </span>
              <Link href="/login" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Tasks login mode
  if (signupMode === "tasks") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Link href="/" className="text-2xl font-bold text-foreground mb-2 block">
              Kaziki<span className="text-blue-600 dark:text-blue-400">Social</span>
            </Link>
            <CardTitle>Sign in with Kaziki Tasks</CardTitle>
            <CardDescription>Use your existing Kaziki Tasks account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleTasksLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tasksEmail">Kaziki Tasks Email</Label>
                <Input
                  id="tasksEmail"
                  type="email"
                  placeholder="Your Tasks account email"
                  value={tasksEmail}
                  onChange={(e) => setTasksEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tasksPassword">Kaziki Tasks Password</Label>
                <Input
                  id="tasksPassword"
                  type="password"
                  placeholder="Your Tasks account password"
                  value={tasksPassword}
                  onChange={(e) => setTasksPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
            </form>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => {
                setSignupMode("choose");
                setTasksEmail("");
                setTasksPassword("");
              }}
              disabled={isLoading}
            >
              Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Email signup mode
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Link href="/" className="text-2xl font-bold text-foreground mb-2 block">
            Kaziki<span className="text-blue-600 dark:text-blue-400">Social</span>
          </Link>
          <CardTitle>Create your account</CardTitle>
          <CardDescription>Start creating social media posts in seconds</CardDescription>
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

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Creating account..." : "Create account"}
            </Button>
          </form>

          <Button
            variant="ghost"
            className="w-full mt-4"
            onClick={() => setSignupMode("choose")}
            disabled={isLoading}
          >
            Back
          </Button>

          <p className="mt-4 text-xs text-center text-muted-foreground">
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
