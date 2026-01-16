import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { sendWhatsAppMessage } from "@/lib/twilio";

// Credit packages configuration (prices in USD)
const CREDIT_PACKAGES = {
  starter: { credits: 10, priceUSD: 5 },
  growth: { credits: 25, priceUSD: 10 },
  scale: { credits: 50, priceUSD: 20 },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, packageId } = body;

    if (!token || !packageId) {
      return NextResponse.json(
        { error: "Token and package ID are required" },
        { status: 400 }
      );
    }

    // Validate package
    const pkg = CREDIT_PACKAGES[packageId as keyof typeof CREDIT_PACKAGES];
    if (!pkg) {
      return NextResponse.json(
        { error: "Invalid package selected" },
        { status: 400 }
      );
    }

    // Find user by setup token
    const user = await prisma.user.findUnique({
      where: { setupToken: token },
      select: {
        id: true,
        whatsappNumber: true,
        setupTokenExpiry: true,
        status: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid setup link" },
        { status: 404 }
      );
    }

    // Check if token has expired
    if (user.setupTokenExpiry && new Date() > user.setupTokenExpiry) {
      return NextResponse.json(
        { error: "This link has expired" },
        { status: 410 }
      );
    }

    // TODO: Integrate with payment provider (Stripe, Paystack, etc.)
    // For now, we'll create a pending transaction and return a mock checkout URL
    // In production, this would:
    // 1. Create a Stripe/Paystack checkout session
    // 2. Return the checkout URL
    // 3. Handle the webhook when payment completes

    // For development/testing: Add credits directly
    if (process.env.NODE_ENV === "development" || process.env.SKIP_PAYMENT === "true") {
      // Add credits directly (for testing)
      await prisma.$transaction([
        prisma.user.update({
          where: { id: user.id },
          data: {
            creditBalance: { increment: pkg.credits },
            status: "ACTIVE",
          },
        }),
        prisma.transaction.create({
          data: {
            userId: user.id,
            amount: pkg.credits,
            type: "top_up",
            description: `${packageId} package - ${pkg.credits} credits ($${pkg.priceUSD})`,
          },
        }),
      ]);

      // Notify user via WhatsApp
      if (user.whatsappNumber) {
        await sendWhatsAppMessage(
          user.whatsappNumber,
          `Payment received! ${pkg.credits} credits have been added to your account.

You're ready to start creating posts - just send me a photo!`
        ).catch(console.error);
      }

      // Return updated user
      const updatedUserWithProfiles = await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          creditBalance: true,
          status: true,
          brandProfiles: {
            select: { businessName: true },
            orderBy: { createdAt: "asc" },
            take: 1,
          },
          connectedAccounts: {
            select: { platform: true, platformUsername: true },
          },
        },
      });
      const updatedUser = updatedUserWithProfiles ? {
        ...updatedUserWithProfiles,
        brandProfile: updatedUserWithProfiles.brandProfiles[0] || null,
      } : null;

      return NextResponse.json({
        success: true,
        user: {
          ...updatedUser,
          creditBalance: Number(updatedUser?.creditBalance),
        },
      });
    }

    // Production: Create checkout session
    // This is a placeholder - implement with your payment provider

    // Example with Stripe:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    // const session = await stripe.checkout.sessions.create({
    //   mode: 'payment',
    //   line_items: [{
    //     price_data: {
    //       currency: 'usd',
    //       product_data: {
    //         name: `${pkg.credits} Kaziki Credits`,
    //       },
    //       unit_amount: pkg.priceUSD * 100, // In cents
    //     },
    //     quantity: 1,
    //   }],
    //   metadata: {
    //     userId: user.id,
    //     packageId,
    //     credits: pkg.credits,
    //   },
    //   success_url: `${process.env.NEXTAUTH_URL}/setup/${token}?success=true`,
    //   cancel_url: `${process.env.NEXTAUTH_URL}/setup/${token}?cancelled=true`,
    // });
    // return NextResponse.json({ checkoutUrl: session.url });

    // For now, return a placeholder
    return NextResponse.json({
      error: "Payment integration not configured. Set SKIP_PAYMENT=true for testing.",
    }, { status: 501 });

  } catch (error) {
    console.error("Purchase error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
