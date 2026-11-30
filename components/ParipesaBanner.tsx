"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { PARIPESA_AFFILIATE_URL } from "@/lib/affiliatePartners";

interface BannerItem {
  id: string;
  title: string;
  image: string;
  alt: string;
}

const BANNERS: BannerItem[] = [
  {
    id: "paripesa_bonus",
    title: "Paripesa 1st Deposit Bonus - Promo Code BKMS254",
    image: "/banners/paripesa/paripesa_bonus_slim.jpg",
    alt: "Paripesa Sports & Casino 1st Deposit Bonus - Promo Code BKMS254",
  },
];

export default function ParipesaBanner({
  initialIndex = 0,
  variantId,
}: {
  initialIndex?: number;
  variantId?: string;
}) {
  const pinnedBanner = variantId ? BANNERS.find((b) => b.id === variantId) : undefined;
  const safeInitial = ((initialIndex % BANNERS.length) + BANNERS.length) % BANNERS.length;
  const [selectedBanner, setSelectedBanner] = useState<BannerItem>(pinnedBanner || BANNERS[safeInitial]);

  useEffect(() => {
    if (pinnedBanner) {
      setSelectedBanner(pinnedBanner);
      return;
    }
    const randomIndex = Math.floor(Math.random() * BANNERS.length);
    setSelectedBanner(BANNERS[randomIndex]);
  }, [pinnedBanner]);

  return (
    <div className="w-full my-3 px-1 sm:px-0">
      <a
        href={PARIPESA_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="group block relative overflow-hidden rounded-xl border border-gray-200/90 bg-slate-950 shadow-xs animate-pulse-subtle transition-all duration-300 max-w-2xl mx-auto cursor-pointer aspect-[1024/148]"
        title="Paripesa Bonus with Promo Code BKMS254"
      >
        <div className="relative w-full h-full overflow-hidden">
          <Image
            src={selectedBanner.image}
            alt={selectedBanner.alt}
            width={1024}
            height={148}
            priority={false}
            className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-300"
          />
        </div>
      </a>
    </div>
  );
}
