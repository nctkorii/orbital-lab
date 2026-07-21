import type { Metadata } from "next";
import { headers } from "next/headers";
import { Oxanium, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./interface.css";
import "./observatory.css";
import "./lab-cyber-ui.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const oxanium = Oxanium({
  variable: "--font-oxanium",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.includes("localhost") ? "http" : "https");
  const baseUrl = new URL(`${protocol}://${host}`);
  const description =
    "Explore a date-aware 3D solar system model powered by NASA/JPL orbital elements.";
  const imageUrl = new URL("/og-cyber.png", baseUrl).toString();

  return {
    metadataBase: baseUrl,
    title: {
      default: "Orbital Lab — Interactive Solar System",
      template: "%s · Orbital Lab",
    },
    description,
    keywords: [
      "solar system",
      "space simulation",
      "Three.js",
      "NASA",
      "JPL",
      "orbital mechanics",
    ],
    openGraph: {
      title: "Orbital Lab — Interactive Solar System",
      description,
      type: "website",
      url: baseUrl,
      images: [{ url: imageUrl, width: 1536, height: 1024, alt: "Orbital Lab cyber-mission startup with the Parker Solar Probe" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Orbital Lab — Interactive Solar System",
      description,
      images: [imageUrl],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${oxanium.variable}`}
    >
      <head>
        <link
          rel="preload"
          href="/images/probe/parker-probe-rig.png"
          as="image"
          type="image/png"
          fetchPriority="high"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
