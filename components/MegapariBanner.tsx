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
    <div className="w-full my-2">
      <a
        href={MEGAPARI_AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="block w-full h-[38px] sm:h-[42px] bg-[#0b2a58] overflow-hidden cursor-pointer"
        title="Megapari 200% Welcome Bonus on the First Deposits"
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
