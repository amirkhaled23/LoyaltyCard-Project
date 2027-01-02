import { getMissingEnvVars } from "@/lib/env";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import { SetupScreen } from "@/components/SetupScreen";
import { HomeClient } from "@/components/HomeClient";
import { landingCopy } from "@/components/landing/copy";

const SOFTWARE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Seal",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web, Android, iOS",
  url: "https://seal-eg.vercel.app",
  description:
    "Digital loyalty card and customer retention platform for cafés, restaurants, salons, barbershops, bakeries, and retail stores.",
  offers: [
    {
      "@type": "Offer",
      name: "Monthly",
      price: "399",
      priceCurrency: "EGP",
      url: "https://seal-eg.vercel.app/pricing",
    },
    {
      "@type": "Offer",
      name: "Yearly",
      price: "3990",
      priceCurrency: "EGP",
      url: "https://seal-eg.vercel.app/pricing",
    },
  ],
};

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: landingCopy.en.faq.items.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export default function HomePage() {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/roast-and-co-strip.jpg"
        fetchPriority="high"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }}
      />
      <HomeClient
        googleWalletActive={isGoogleWalletEnabled()}
        appleWalletActive={isAppleWalletVerified()}
      />
    </>
  );
}
