import type { Metadata } from "next";
import Script from "next/script";
import { Montserrat } from "next/font/google";
import "./globals.css";


import Navbar from "@/components/Navbar";
import { Providers } from "@/components/Providers";


const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.bookiesmasters.com"),
  title: "BookiesMasters",
  description: "Free football predictions, fixtures, events, odds, livescores & insights",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon-48x48.png", type: "image/png", sizes: "48x48" },
      { url: "/icon-96x96.png", type: "image/png", sizes: "96x96" },
      { url: "/icon-144x144.png", type: "image/png", sizes: "144x144" },
      { url: "/icon-192x192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "BookiesMasters | Premier Football Predictions",
    description: "Get free football predictions, live scores, and expert insights for all major leagues.",
    url: "https://www.bookiesmasters.com",
    siteName: "BookiesMasters",
    images: [
      {
        url: "/bookiesmasters_social_cover.png",
        width: 1200,
        height: 630,
        alt: "BookiesMasters Social Cover",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BookiesMasters",
    description: "Free football predictions, fixtures, events, odds, livescores & insights",
    images: ["/bookiesmasters_social_cover.png"],
    creator: "@bookiesmasters",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${montserrat.variable} antialiased bg-gray-50 flex flex-col min-h-screen w-full max-w-full overflow-x-clip`}
      >
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-N2MSB811W7"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-N2MSB811W7');
          `}
        </Script>

        {/* Meta Pixel */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '1926768254607264');
            fbq('init', '4231012747229353'); // Secondary Pixel
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          <img height="1" width="1" style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=1926768254607264&ev=PageView&noscript=1"
          />
          <img height="1" width="1" style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=4231012747229353&ev=PageView&noscript=1"
          />
        </noscript>

        {/* Organization Schema for Google Knowledge Graph */}
        <Script id="org-schema" type="application/ld+json">
          {`
            {
              "@context": "https://schema.org",
              "@type": "SportsOrganization",
              "name": "BookiesMasters",
              "url": "https://www.bookiesmasters.com",
              "logo": "https://www.bookiesmasters.com/bookiesmasters_logo_circle.png",
              "sameAs": [
                "https://www.facebook.com/profile.php?id=61556994182742",
                "https://twitter.com/bookiesmasters"
              ]
            }
          `}
        </Script>

        <Providers>
          <Navbar />
          <main className="flex-1 w-full min-w-0 overflow-x-clip">{children}</main>
        </Providers>
      </body>
    </html>
  );
}


