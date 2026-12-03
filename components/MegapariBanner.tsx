"use client";

import React from "react";
import Image from "next/image";
import { MEGAPARI_AFFILIATE_URL } from "@/lib/affiliatePartners";

export default function MegapariBanner({ variantId: _variantId }: { variantId?: string } = {}) {
  return (
    <div className="w-full my-2 overflow-hidden">
      <a
        href={MEGAPARI_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center justify-between w-full h-[42px] sm:h-[44px] pr-2 sm:pr-3 bg-gradient-to-r from-[#071f42] via-[#0b2a58] to-[#071f42] cursor-pointer select-none overflow-hidden"
        title="Megapari 200% Welcome Bonus on First Deposits"
      >
        {/* Left: Player + Official MEGA:PARI Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 h-full shrink-0">
          <div className="h-full flex items-end shrink-0">
            <Image
              src="/banners/megapari/megapari_yamal_cutout.png"
              alt=""
              width={44}
              height={44}
              priority={false}
              className="h-full w-auto object-cover object-top"
            />
          </div>
          <Image
            src="/banners/megapari/megapari_logo.png"
            alt="MEGAPARI"
            width={110}
            height={14}
            priority={false}
            className="h-2.5 sm:h-3.5 w-auto object-contain shrink-0"
          />
        </div>

        {/* Center: 200% Welcome Bonus Copy */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 px-1">
          <span className="text-[#fbbf24] font-black italic text-[13px] sm:text-[16px] leading-none shrink-0">
            200%
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5 leading-none min-w-0">
            <span className="text-white font-extrabold uppercase text-[8.5px] sm:text-[10.5px] whitespace-nowrap">
              WELCOME BONUS
            </span>
            <span className="hidden sm:inline text-gray-200 italic font-semibold text-[9.5px] whitespace-nowrap">
              on first deposits
            </span>
          </div>
        </div>

        {/* Right: CTA + Gift Visual + 18+ */}
        <div className="flex items-center gap-1.5 sm:gap-2 h-full shrink-0">
          <span className="flex items-center justify-center bg-[#e11d48] text-white font-black uppercase text-[8px] sm:text-[9.5px] px-2 sm:px-2.5 py-0.5 rounded-full tracking-tight whitespace-nowrap">
            GET BONUS
          </span>
          <div className="hidden sm:flex h-full items-center shrink-0">
            <Image
              src="/banners/megapari/megapari_gift_cutout.png"
              alt=""
              width={40}
              height={44}
              priority={false}
              className="h-full w-auto object-contain"
            />
          </div>
          <span className="w-3.5 h-3.5 rounded-full bg-white text-[#071f42] font-black text-[6.5px] sm:text-[7.5px] flex items-center justify-center shrink-0">
            18+
          </span>
        </div>
      </a>
    </div>
  );
}
