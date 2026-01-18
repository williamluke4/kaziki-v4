import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Terms of Service</CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <p className="text-muted-foreground">Last updated: January 2026</p>

            <h2 className="text-lg font-semibold text-foreground mt-6">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Kaziki Social, you agree to be bound by these
              Terms of Service. If you do not agree, please do not use our service.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">2. Description of Service</h2>
            <p>
              Kaziki Social is an AI-powered social media content generation tool
              that helps you create captions and posts for various social media platforms.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">3. User Responsibilities</h2>
            <p>You agree to:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Provide accurate account information</li>
              <li>Keep your login credentials secure</li>
              <li>Only upload content you have rights to use</li>
              <li>Not use the service for illegal purposes</li>
              <li>Comply with all applicable laws and platform policies</li>
            </ul>

            <h2 className="text-lg font-semibold text-foreground mt-6">4. Content Ownership</h2>
            <p>
              You retain ownership of all content you upload. By using our service,
              you grant us a license to process your content for the purpose of
              generating AI-powered captions and publishing to your social accounts.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">5. AI-Generated Content</h2>
            <p>
              AI-generated captions are suggestions and may require review before
              publishing. You are responsible for reviewing and approving all content
              before it is published to your social media accounts.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">6. Payments and Credits</h2>
            <p>
              Our service operates on a credit-based system. Credits are non-refundable
              once used. Pricing is subject to change with notice.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">7. Limitation of Liability</h2>
            <p>
              Kaziki Social is provided &quot;as is&quot; without warranties. We are not
              liable for any damages arising from your use of the service, including
              but not limited to content published to your social media accounts.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">8. Termination</h2>
            <p>
              We may terminate or suspend your account at any time for violation of
              these terms. You may delete your account at any time through the settings page.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">9. Changes to Terms</h2>
            <p>
              We may update these terms from time to time. Continued use of the service
              after changes constitutes acceptance of the new terms.
            </p>

            <h2 className="text-lg font-semibold text-foreground mt-6">10. Contact</h2>
            <p>
              For questions about these terms, contact us at support@kaziki.app
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
