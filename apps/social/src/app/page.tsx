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
  Fingerprint,
  Check,
  Instagram,
  Facebook,
  Linkedin,
  MessageCircle,
  Brain,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Navigation */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-gray-900">
            Kaziki<span className="text-blue-600">Social</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login">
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
          Now with LinkedIn &amp; WhatsApp
        </Badge>
        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-none">
          Submit a photo.
          <br />
          <span className="text-blue-600">Receive ready-to-publish posts.</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Our AI agent goes through a refined multi-step process to craft fully contextualized captions
          for Instagram, Facebook, TikTok, LinkedIn, and WhatsApp. You review before posting.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
          <a href="https://wa.me/14155238886?text=Hi" target="_blank" rel="noopener noreferrer">
            <Button size="lg" className="text-lg px-8 bg-green-600 hover:bg-green-700">
              <MessageCircle className="mr-2 h-5 w-5" />
              Start via WhatsApp
            </Button>
          </a>
          <Link href="/signup">
            <Button size="lg" variant="outline" className="text-lg px-8">
              Sign up on Web
            </Button>
          </Link>
        </div>
        <p className="text-sm text-gray-500 mb-12">
          WhatsApp is the fastest way to get started — no account needed
        </p>

        {/* Platform Icons */}
        <div className="flex items-center justify-center gap-6 text-gray-400 flex-wrap">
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
      <section id="how-it-works" className="bg-white py-20 scroll-mt-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">How It Works</h2>
          <p className="text-gray-600 text-center mb-12 max-w-xl mx-auto">
            Three simple steps from photo to published posts
          </p>

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Camera className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">1. Send a photo</h3>
              <p className="text-gray-600">
                Upload via our web app or just send it to our WhatsApp bot
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">2. We write it</h3>
              <p className="text-gray-600">
                AI creates platform-optimized captions for all 5 platforms
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">3. You approve</h3>
              <p className="text-gray-600">
                Review, edit if needed, and we publish to all your connected accounts
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">Why Kaziki Social?</h2>
          <p className="text-gray-600 text-center mb-12 max-w-xl mx-auto">
            Built for busy business owners who want consistent social presence without the hassle
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <Card>
              <CardHeader>
                <Brain className="w-10 h-10 text-indigo-600 mb-2" />
                <CardTitle>Scientifically-backed engagement</CardTitle>
                <CardDescription>
                  We use proven psychology principles behind social media engagement to create genuine,
                  substantive posts — not just AI slop.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Repeat className="w-10 h-10 text-blue-600 mb-2" />
                <CardTitle>Zero hassle social media</CardTitle>
                <CardDescription>
                  Take all the hassle out of effective social media management. Just send a photo and we handle the rest.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Sparkles className="w-10 h-10 text-amber-600 mb-2" />
                <CardTitle>Personalized to your brand</CardTitle>
                <CardDescription>
                  Tell us about you, your brand, and your context. We&apos;ll craft personalized posts that resonate with your audience.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <MessageCircle className="w-10 h-10 text-green-600 mb-2" />
                <CardTitle>WhatsApp workflow</CardTitle>
                <CardDescription>
                  Send a photo via WhatsApp, approve with a reply. No app needed.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Users className="w-10 h-10 text-purple-600 mb-2" />
                <CardTitle>All platforms, one photo</CardTitle>
                <CardDescription>
                  Instagram, Facebook, TikTok, LinkedIn, and WhatsApp — each optimized for its platform
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Check className="w-10 h-10 text-teal-600 mb-2" />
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
      <section className="bg-white py-20" id="pricing">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">Simple, Pay-As-You-Go Pricing</h2>
          <p className="text-gray-600 text-center mb-12 max-w-xl mx-auto">
            No subscriptions. No commitments. Just pay for what you use.
          </p>

          <div className="max-w-lg mx-auto">
            <Card className="border-2 border-blue-600 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg">
                No subscription required
              </div>
              <CardHeader className="text-center pt-8">
                <CardTitle className="text-2xl">Pay As You Go</CardTitle>
                <CardDescription>From R9.90 per post, all 5 platforms</CardDescription>
                <div className="mt-6">
                  <span className="text-5xl font-bold">R9.90</span>
                  <p className="text-gray-500 mt-2">per post (10 credits for R99)</p>
                  <p className="text-blue-600 font-semibold mt-3">Buy more, save more</p>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <ul className="space-y-4">
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <span>AI-generated captions for 5 platforms</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <span>Personalized to your brand voice</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <span>Platform-optimized hashtags</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <span>Quality-checked by AI before you see it</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <span>Edit and regenerate until you&apos;re happy</span>
                  </li>
                </ul>
                <div className="mt-8 space-y-3">
                  <a
                    href="https://wa.me/14155238886?text=Hi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <Button className="w-full h-12 text-lg bg-green-600 hover:bg-green-700">
                      <MessageCircle className="mr-2 h-5 w-5" />
                      Start via WhatsApp
                    </Button>
                  </a>
                  <Link href="/signup" className="block">
                    <Button variant="outline" className="w-full h-12 text-lg">
                      Sign up on Web
                    </Button>
                  </Link>
                </div>
                <p className="text-center text-sm text-gray-500 mt-4">
                  WhatsApp is fastest — set up in 2 minutes via chat
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-blue-600">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to save hours every week?</h2>
          <p className="text-blue-100 mb-8 max-w-xl mx-auto">
            Join businesses that spend less time on social media and more time running their
            business.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="https://wa.me/14155238886?text=Hi" target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="text-lg px-8 bg-green-600 hover:bg-green-700">
                <MessageCircle className="mr-2 h-5 w-5" />
                Start via WhatsApp
              </Button>
            </a>
            <Link href="/signup">
              <Button size="lg" variant="secondary" className="text-lg px-8">
                Sign up on Web
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-white font-bold text-lg mb-4">
                Kaziki<span className="text-blue-400">Social</span>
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
                  <Link href="/login" className="hover:text-white">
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
