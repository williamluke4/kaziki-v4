"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { CreditCard, Plus, Loader2, Check, ArrowRight } from "lucide-react";
import { PRICING } from "@/lib/pricing";

interface BillingInfo {
  creditBalance: number;
  currentTier: string;
  postsThisMonth: number;
  transactions: {
    id: string;
    amount: number;
    type: string;
    description: string;
    createdAt: string;
  }[];
}

export default function BillingSettingsPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [billing, setBilling] = useState<BillingInfo>({
    creditBalance: 0,
    currentTier: "starter",
    postsThisMonth: 0,
    transactions: [],
  });

  useEffect(() => {
    fetchBilling();
  }, []);

  const fetchBilling = async () => {
    try {
      const response = await fetch("/api/billing");
      if (response.ok) {
        const data = await response.json();
        setBilling(data);
      }
    } catch {
      toast.error("Failed to load billing info");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTopUp = async (amount: number) => {
    toast.info(`Top up $${amount} - Stripe integration required`);
    // In production, this would redirect to Stripe checkout
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const tiers = Object.entries(PRICING.TIERS).map(([key, tier]) => ({
    id: key,
    ...tier,
    isCurrent: billing.currentTier === key,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground text-foreground">Billing & Credits</h1>
        <p className="text-muted-foreground">Manage your subscription and credits</p>
      </div>

      {/* Balance Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span>Credit Balance</span>
            <Button onClick={() => handleTopUp(10)} className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Top Up
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-foreground">${billing.creditBalance.toFixed(2)}</span>
            <span className="text-muted-foreground">
              ({Math.floor(billing.creditBalance / PRICING.POST_PRICE)} posts remaining)
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {billing.postsThisMonth} posts created this month
          </p>
        </CardContent>
      </Card>

      {/* Quick Top Up */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[5, 10, 25, 50].map((amount) => (
          <Button
            key={amount}
            variant="outline"
            className="h-auto py-4 flex flex-col"
            onClick={() => handleTopUp(amount)}
          >
            <span className="text-2xl font-bold text-foreground">${amount}</span>
            <span className="text-xs text-muted-foreground">
              ~{Math.floor(amount / PRICING.POST_PRICE)} posts
            </span>
          </Button>
        ))}
      </div>

      <Separator />

      {/* Subscription Tiers */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Subscription Plans</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {tiers.map((tier) => (
            <Card
              key={tier.id}
              className={tier.isCurrent ? "border-blue-600 border-2" : ""}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{tier.name}</CardTitle>
                  {tier.isCurrent && <Badge>Current</Badge>}
                </div>
                <CardDescription>
                  {tier.price === 0 ? (
                    <span className="text-2xl font-bold text-foreground">Free</span>
                  ) : (
                    <>
                      <span className="text-2xl font-bold text-foreground">${tier.price}</span>
                      <span className="text-muted-foreground">/month</span>
                    </>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    {tier.monthlyPosts} posts/month
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ${tier.pricePerExtra}/extra post
                  </li>
                </ul>
                {!tier.isCurrent && (
                  <Button
                    className="w-full mt-4"
                    variant={tier.id === "growth" ? "default" : "outline"}
                  >
                    {tier.price === 0 ? "Downgrade" : "Upgrade"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Separator />

      {/* Transaction History */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Transaction History</h2>
        <Card>
          <CardContent className="p-0">
            {billing.transactions.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No transactions yet</p>
            ) : (
              <div className="divide-y">
                {billing.transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{tx.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`font-medium ${
                        tx.amount > 0 ? "text-green-600 dark:text-green-400" : "text-foreground"
                      }`}
                    >
                      {tx.amount > 0 ? "+" : ""}${Math.abs(tx.amount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
