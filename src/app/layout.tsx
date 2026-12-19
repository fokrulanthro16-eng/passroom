import type { Metadata, Viewport } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PassRoom — One calm room for real-life plans",
  description:
    "No accounts. No dead group chats. Share a 4-digit code or QR. Clears automatically in 24 hours.",
  manifest: "/manifest.json",
  openGraph: {
    title: "PassRoom — One calm room for real-life plans",
    description:
      "No accounts. No dead group chats. Share a 4-digit code or QR. Clears automatically in 24 hours.",
    siteName: "PassRoom",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "PassRoom — One calm room for real-life plans",
    description:
      "No accounts. No dead group chats. Share a 4-digit code or QR. Clears automatically in 24 hours.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PassRoom",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#145343",
};

const easyViewInitScript = `(function(){try{if(window.localStorage.getItem("passroom:easy-view")==="true"){document.documentElement.dataset.easyView="true";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: easyViewInitScript }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
