import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <p className="text-muted-foreground">Last updated: January 2026</p>

            <h2 className="text-lg font-semibold text-foreground mt-6">1. Information We Collect</h2>
            <p>
              Kaziki Social collects information you provide directly, including:
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Account information (email, name)</li>
              <li>Media you upload (photos, videos)</li>
              <li>Brand profile information</li>
              <li>Connected social media accounts</li>
            </ul>

            <h2 className="text-lg font-semibold text-foreground mt-6">2. How We Use Your Information</h2>
            <p>We use your information to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Generate AI-powered social media captions</li>
              <li>Store and manage your posts</li>
              <li>Publish content to your connected accounts</li>
              <li>Improve our services</li>
            </ul>

            <h2 className="text-lg font-semibold text-foreground mt-6">3. Data Storage</h2>
            <p>
              Your data is stored securely using industry-standard encryption.
              Media files are stored in secure cloud storage with signed URLs
              for access control.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">4. Third-Party Services</h2>
            <p>We use the following third-party services:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Anthropic (Claude AI) for content generation</li>
              <li>Supabase for data storage</li>
              <li>Vercel for hosting</li>
              <li>Late for social media publishing</li>
            </ul>

            <h2 className="text-lg font-semibold text-foreground mt-6">5. Your Rights</h2>
            <p>You have the right to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Access your data</li>
              <li>Delete your account and data</li>
              <li>Export your data</li>
              <li>Opt out of marketing communications</li>
            </ul>

            <h2 className="text-lg font-semibold text-foreground mt-6">6. Contact</h2>
            <p>
              For privacy-related questions, contact us at privacy@kaziki.app
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
