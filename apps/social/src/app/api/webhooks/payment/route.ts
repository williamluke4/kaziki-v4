import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { sendWhatsAppMessage } from "@/lib/twilio";

// Credit packages configuration (must match purchase route, prices in USD)
const CREDIT_PACKAGES = {
  starter: { credits: 10, priceUSD: 5 },
  growth: { credits: 25, priceUSD: 10 },
  scale: { credits: 50, priceUSD: 20 },
};

/**
 * Payment webhook handler
 * Called by payment provider (Stripe, Paystack, etc.) when payment completes
 */
export async function POST(request: NextRequest) {
  try {
    // Get the raw body for signature verification
    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature") ||
                      request.headers.get("x-paystack-signature");

    // TODO: Verify webhook signature based on payment provider
    // Example for Stripe:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    // const event = stripe.webhooks.constructEvent(
    //   rawBody,
    //   signature,
    //   process.env.STRIPE_WEBHOOK_SECRET
    // );

    // Parse the body
    const event = JSON.parse(rawBody);

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed":
      case "charge.success": // Paystack
        await handleSuccessfulPayment(event.data);
        break;

      case "payment_intent.payment_failed":
      case "charge.failed": // Paystack
        await handleFailedPayment(event.data);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Payment webhook error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

async function handleSuccessfulPayment(data: any) {
  // Extract metadata from the payment
  // Stripe puts it in data.object.metadata
  // Paystack puts it in data.metadata
  const metadata = data.object?.metadata || data.metadata || {};
  const { userId, packageId, credits } = metadata;

  if (!userId || !credits) {
    console.error("Missing metadata in payment:", metadata);
    return;
  }

  const creditAmount = parseInt(credits, 10);

  // Find the user
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, whatsappNumber: true, creditBalance: true },
  });

  if (!user) {
    console.error("User not found for payment:", userId);
    return;
  }

  // Add credits to user account
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        creditBalance: { increment: creditAmount },
        status: "ACTIVE",
      },
    }),
    prisma.transaction.create({
      data: {
        userId,
        amount: creditAmount,
        type: "top_up",
        description: `${packageId || "custom"} package - ${creditAmount} credits`,
      },
    }),
  ]);

  // Notify user via WhatsApp
  if (user.whatsappNumber) {
    const newBalance = Number(user.creditBalance) + creditAmount;
    await sendWhatsAppMessage(
      user.whatsappNumber,
      `Payment received! ${creditAmount} credits have been added to your account.

💳 New balance: ${newBalance} credits

You're ready to start creating posts - just send me a photo!`
    ).catch(console.error);
  }

  console.log(`Added ${creditAmount} credits to user ${userId}`);
}

async function handleFailedPayment(data: any) {
  const metadata = data.object?.metadata || data.metadata || {};
  const { userId } = metadata;

  if (!userId) return;

  // Find the user
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { whatsappNumber: true },
  });

  // Notify user of failure
  if (user?.whatsappNumber) {
    await sendWhatsAppMessage(
      user.whatsappNumber,
      `Your payment couldn't be processed. Please try again or contact support if the problem persists.

Type LOGIN to try again.`
    ).catch(console.error);
  }
}
