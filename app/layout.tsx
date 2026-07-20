import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./interface.css";
import "./observatory.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
  const imageUrl = new URL("/og.png", baseUrl).toString();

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
      images: [{ url: imageUrl, width: 1536, height: 1024, alt: "Orbital Lab solar system workspace" }],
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
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
