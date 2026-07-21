import type { Metadata } from "next";
import { Figtree, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    return new URL(`https://${process.env.VERCEL_URL}`);
  }
  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  title: {
    default: "chetGPT",
    template: "%s · chetGPT",
  },
  applicationName: "chetGPT",
  description:
    "A satirical ChatGPT parody that replies like your friend Chet, trained on WhatsApp archaeology.",
  metadataBase: siteUrl(),
  openGraph: {
    title: "chetGPT",
    description:
      "ChatGPT's less employed cousin — trained on one group chat and zero shame.",
    type: "website",
    siteName: "chetGPT",
  },
  twitter: {
    card: "summary_large_image",
    title: "chetGPT",
    description:
      "ChatGPT's less employed cousin — trained on one group chat and zero shame.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${syne.variable} ${figtree.variable} h-full`}>
      <body className="h-full overflow-hidden antialiased">{children}</body>
    </html>
  );
}
