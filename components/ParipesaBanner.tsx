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
} = {}) {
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
    <div className="w-full my-2">
      <a
        href={PARIPESA_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="block w-full h-[38px] sm:h-[42px] bg-[#00349d] overflow-hidden cursor-pointer"
        title="Paripesa Bonus with Promo Code BKMS254"
      >
        <div className="relative w-full h-full overflow-hidden">
          <Image
            src={selectedBanner.image}
            alt={selectedBanner.alt}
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
