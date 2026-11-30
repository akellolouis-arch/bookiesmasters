"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { MEGAPARI_AFFILIATE_URL } from "@/lib/affiliatePartners";

interface BannerItem {
  id: string;
  title: string;
  image: string;
  alt: string;
}

const BANNERS: BannerItem[] = [
  {
    id: "megapari_yamal",
    title: "Megapari Lamine Yamal 200% Welcome Bonus",
    image: "/banners/megapari/megapari_yamal_slim.jpg",
    alt: "Megapari 200% Welcome Bonus on the First Deposits",
  },
];

export default function MegapariBanner({ variantId }: { variantId?: string } = {}) {
  const pinnedBanner = variantId ? BANNERS.find((b) => b.id === variantId) : undefined;
  const [selectedBanner, setSelectedBanner] = useState<BannerItem>(pinnedBanner || BANNERS[0]);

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
        href={MEGAPARI_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="group block relative overflow-hidden rounded-xl border border-gray-200/90 bg-[#0d2a4c] shadow-xs animate-pulse-subtle transition-all duration-300 max-w-2xl mx-auto cursor-pointer aspect-[1024/148]"
        title="Megapari 200% Welcome Bonus on the First Deposits"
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
