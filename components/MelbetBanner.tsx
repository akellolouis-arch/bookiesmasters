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
        className="block w-full h-[38px] sm:h-[42px] bg-[#1b242c] overflow-hidden cursor-pointer"
        title="Melbet Exclusive Bonus on First Deposit $100"
      >
        <div className="relative w-full h-full overflow-hidden">
          <Image
            src="/banners/melbet/melbet_bonus_100_2x.webp"
            alt="Melbet Exclusive Bonus on First Deposit $100 - Crypto Friendly"
            width={1200}
            height={96}
            priority={false}
            className="w-full h-full object-fill"
          />
        </div>
      </a>
    </div>
  );
}
