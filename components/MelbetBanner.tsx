"use client";

import React from "react";
import Image from "next/image";
import { MELBET_AFFILIATE_URL } from "@/lib/affiliatePartners";

export default function MelbetBanner() {
  return (
    <div className="w-full my-2">
      <a
        href={MELBET_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="block w-full h-[42px] sm:h-[46px] bg-gradient-to-r from-[#455566] via-[#2c3844] to-[#232d31] overflow-hidden cursor-pointer"
        title="Melbet Exclusive Bonus on First Deposit $100"
      >
        <div className="relative w-full h-full overflow-hidden">
          <Image
            src="/banners/melbet/melbet_bonus_100_2x.webp"
            alt="Melbet Exclusive Bonus on First Deposit $100 - Crypto Friendly"
            width={936}
            height={120}
            priority={false}
            className="w-full h-full object-contain"
          />
        </div>
      </a>
    </div>
  );
}
