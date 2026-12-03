"use client";

import dynamic from "next/dynamic";
import type { PaystackCheckoutProps } from "@/components/PaystackCheckoutInner";

const PaystackCheckoutInner = dynamic(
  () => import("@/components/PaystackCheckoutInner"),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col items-center w-full">
        <div className="w-full h-[52px] rounded-lg bg-[#09A5A3]/70 animate-pulse" />
        <p className="text-center text-xs text-gray-500 mt-3">
          Secure payment processed by Paystack. Mobile Money and Cards supported.
        </p>
      </div>
    ),
  }
);

export default function PaystackCheckout(props: PaystackCheckoutProps) {
  return <PaystackCheckoutInner {...props} />;
}
