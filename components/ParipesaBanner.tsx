"use client";

import React from "react";
import Image from "next/image";
import { PARIPESA_AFFILIATE_URL } from "@/lib/affiliatePartners";

export default function ParipesaBanner({
  initialIndex: _initialIndex,
  variantId: _variantId,
}: {
  initialIndex?: number;
  variantId?: string;
} = {}) {
  return (
    <div className="w-full my-2 overflow-hidden">
      <a
        href={PARIPESA_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center justify-between w-full h-[42px] sm:h-[44px] pr-2 sm:pr-3 bg-gradient-to-r from-[#0058c4] via-[#003199] to-[#0058c4] cursor-pointer select-none overflow-hidden"
        title="Paripesa 1st Deposit Bonus with Promo Code BKMS254"
      >
        {/* Left: Player + Official PARIPESA Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 h-full shrink-0">
          <div className="h-full flex items-end shrink-0">
            <Image
              src="/banners/paripesa/paripesa_player.png"
              alt=""
              width={44}
              height={44}
              priority={false}
              className="h-full w-auto object-contain object-bottom"
            />
          </div>
          <Image
            src="/banners/paripesa/paripesa_logo_white.png"
            alt="PARIPESA"
            width={110}
            height={16}
            priority={false}
            className="h-3 sm:h-3.5 w-auto object-contain shrink-0"
          />
        </div>

        {/* Center: Bonus Copy & Promo Code */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 min-w-0 px-1 text-center">
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5 leading-none min-w-0">
            <span className="text-[#fbbf24] font-black italic uppercase text-[9.5px] sm:text-[11px] whitespace-nowrap">
              GET BONUS
            </span>
            <span className="text-white font-bold italic uppercase text-[8px] sm:text-[10px] whitespace-nowrap">
              ON 1ST DEPOSIT
            </span>
          </div>
          <span className="hidden xs:inline-flex sm:inline-flex items-center bg-[#f59e0b] text-[#081242] font-black text-[8px] sm:text-[9.5px] px-1.5 py-0.5 rounded-full tracking-tight shrink-0 whitespace-nowrap">
            CODE: BKMS254
          </span>
        </div>

        {/* Right: CTA + 18+ Badge */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="flex items-center justify-center bg-[#f59e0b] text-[#081242] font-black uppercase text-[8px] sm:text-[9.5px] px-2 sm:px-2.5 py-0.5 rounded-full tracking-tight whitespace-nowrap">
            GET BONUS
          </span>
          <span className="w-3.5 h-3.5 rounded-full bg-white text-[#003199] font-black text-[6.5px] sm:text-[7.5px] flex items-center justify-center shrink-0">
            18+
          </span>
        </div>
      </a>
    </div>
  );
}
