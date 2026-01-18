import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Camera,
  Sparkles,
  Send,
  Repeat,
  Users,
  Check,
  Instagram,
  Facebook,
  Linkedin,
  MessageCircle,
  Brain,
  Upload,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Navigation */}
      <nav className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <img src="/logo-social.svg" alt="" className="w-8 h-8 hidden sm:block" />
            <span>Kaziki<span className="text-blue-600 dark:text-blue-400">Social</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login?app=social">
              <Button variant="ghost">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <Badge variant="secondary" className="mb-6">
          5 platforms, one upload
        </Badge>
        <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 leading-none">
          Submit a photo.
          <br />
          <span className="text-blue-600 dark:text-blue-400">Receive ready-to-publish posts.</span>
        </h1>
        <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
          Our AI agent goes through a refined multi-step process to craft fully contextualized captions
          for Instagram, Facebook, TikTok, LinkedIn, and WhatsApp. You review before posting.
        </p>
        <div className="flex justify-center mb-12">
          <Link href="/signup">
            <Button size="lg" className="text-lg px-8">
              Get Started
            </Button>
          </Link>
        </div>

        {/* Platform Icons */}
        <div className="flex items-center justify-center gap-6 text-muted-foreground flex-wrap">
          <Instagram className="w-7 h-7" />
          <Facebook className="w-7 h-7" />
          <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
          </svg>
          <Linkedin className="w-7 h-7" />
          <MessageCircle className="w-7 h-7" />
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-background py-20 scroll-mt-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-foreground text-center mb-4">How It Works</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-xl mx-auto">
            Three simple steps from photo to published posts
          </p>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">1. Upload a photo</h3>
              <p className="text-muted-foreground">
                Drop your image into our web app — that&apos;s all you need to do
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">2. We write it</h3>
              <p className="text-muted-foreground">
                AI creates platform-optimized captions for all 5 platforms
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">3. You approve</h3>
              <p className="text-muted-foreground">
                Review, edit if needed, then copy to your socials or auto-publish
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-foreground text-center mb-4">Why Kaziki Social?</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-xl mx-auto">
            Built for busy business owners who want consistent social presence without the hassle
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <Card>
              <CardHeader>
                <Brain className="w-10 h-10 text-indigo-600 dark:text-indigo-400 mb-2" />
                <CardTitle>Scientifically-backed engagement</CardTitle>
                <CardDescription>
                  We use proven psychology principles behind social media engagement to create genuine,
                  substantive posts — not just AI slop.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Repeat className="w-10 h-10 text-blue-600 dark:text-blue-400 mb-2" />
                <CardTitle>Zero hassle social media</CardTitle>
                <CardDescription>
                  Take all the hassle out of effective social media management. Just upload a photo and we handle the rest.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Sparkles className="w-10 h-10 text-amber-600 dark:text-amber-400 mb-2" />
                <CardTitle>Personalized to your brand</CardTitle>
                <CardDescription>
                  Tell us about you, your brand, and your context. We&apos;ll craft personalized posts that resonate with your audience.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Upload className="w-10 h-10 text-green-600 dark:text-green-400 mb-2" />
                <CardTitle>Simple upload workflow</CardTitle>
                <CardDescription>
                  Just drag and drop your photo. We handle everything else — captions, hashtags, formatting.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Users className="w-10 h-10 text-purple-600 dark:text-purple-400 mb-2" />
                <CardTitle>All platforms, one photo</CardTitle>
                <CardDescription>
                  Instagram, Facebook, TikTok, LinkedIn, and WhatsApp — each optimized for its platform
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Check className="w-10 h-10 text-teal-600 dark:text-teal-400 mb-2" />
                <CardTitle>Quality checked</CardTitle>
                <CardDescription>
                  Every post is reviewed by a second AI before you see it — catching mistakes before
                  they go live
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-background py-20" id="pricing">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-foreground text-center mb-4">Simple, Pay-As-You-Go Pricing</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-xl mx-auto">
            No subscriptions. No commitments. Just pay for what you use.
          </p>

          <div className="max-w-lg mx-auto">
            <Card className="border-2 border-blue-600 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg">
                No subscription required
              </div>
              <CardHeader className="text-center pt-8">
                <CardTitle className="text-2xl">Pay As You Go</CardTitle>
                <CardDescription>From $0.50 per post, all 8 platforms</CardDescription>
                <div className="mt-6">
                  <span className="text-5xl font-bold text-foreground">$0.50</span>
                  <p className="text-muted-foreground mt-2">per post (10 credits for $5)</p>
                  <p className="text-blue-600 dark:text-blue-400 font-semibold mt-3">Buy more, save more</p>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <ul className="space-y-4">
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <span>AI-generated captions for 5 platforms</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <span>Personalized to your brand voice</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <span>Platform-optimized hashtags</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <span>Quality-checked by AI before you see it</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <span>Edit and regenerate until you&apos;re happy</span>
                  </li>
                </ul>
                <div className="mt-8">
                  <Link href="/signup" className="block">
                    <Button className="w-full h-12 text-lg">
                      Get Started
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-blue-600 dark:bg-blue-700">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to save hours every week?</h2>
          <p className="text-blue-100 dark:text-blue-200 mb-8 max-w-xl mx-auto">
            Join businesses that spend less time on social media and more time running their
            business.
          </p>
          <Link href="/signup">
            <Button size="lg" variant="secondary" className="text-lg px-8">
              Get Started
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-muted-foreground py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                <img src="/logo-social.svg" alt="" className="w-6 h-6" />
                Kaziki<span className="text-blue-400 dark:text-blue-400">Social</span>
              </h3>
              <p className="text-sm">
                Turn one photo into posts for Instagram, Facebook, TikTok, LinkedIn, and WhatsApp.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/signup" className="hover:text-white">
                    Get Started
                  </Link>
                </li>
                <li>
                  <Link href="/login?app=social" className="hover:text-white">
                    Log In
                  </Link>
                </li>
                <li>
                  <Link href="#pricing" className="hover:text-white">
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="hover:text-white">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/privacy" className="hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-white">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} Kaziki Social. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
