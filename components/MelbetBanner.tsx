"use client";

import React from "react";
import { MELBET_AFFILIATE_URL } from "@/lib/affiliatePartners";

export default function MelbetBanner() {
  return (
    <div className="w-full my-2 overflow-hidden">
      <a
        href={MELBET_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="flex items-center justify-between w-full h-[42px] sm:h-[44px] px-2 sm:px-3 bg-gradient-to-r from-[#0d141d] via-[#172231] to-[#0d141d] cursor-pointer select-none overflow-hidden"
        title="Melbet Exclusive Bonus on First Deposit $100"
      >
        {/* Left: MELBET Wordmark */}
        <div className="flex flex-col justify-center leading-none shrink-0">
          <div className="font-black italic tracking-tight text-[13px] sm:text-[15px]">
            <span className="text-white">MEL</span>
            <span className="text-[#f5a623]">BET</span>
          </div>
          <span className="text-[6.5px] sm:text-[7.5px] text-gray-300 font-semibold uppercase tracking-wide mt-0.5">
            CRYPTO FRIENDLY
          </span>
        </div>

        {/* Center: Bonus Offer */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-0 px-1 text-center">
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5 leading-none min-w-0">
            <span className="text-white font-black italic uppercase text-[9.5px] sm:text-[11px] whitespace-nowrap">
              EXCLUSIVE BONUS
            </span>
            <span className="text-[#f5a623] font-black italic text-[10px] sm:text-[12px] whitespace-nowrap">
              $100
            </span>
          </div>
          <span className="hidden sm:inline text-gray-200 italic font-semibold text-[9.5px] whitespace-nowrap">
            on 1st deposit
          </span>
        </div>

        {/* Right: CTA + 18+ */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="flex items-center justify-center bg-[#f5a623] text-[#0d141d] font-black uppercase text-[8px] sm:text-[9.5px] px-2 sm:px-2.5 py-0.5 rounded-full tracking-tight whitespace-nowrap">
            GET BONUS
          </span>
          <span className="w-3.5 h-3.5 rounded-full bg-white text-[#0d141d] font-black text-[6.5px] sm:text-[7.5px] flex items-center justify-center shrink-0">
            18+
          </span>
        </div>
      </a>
    </div>
  );
}
