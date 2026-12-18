import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { SplashScreen } from "@/components/splash-screen";
import { CookieConsentBanner } from "@/components/cookie-consent";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { headers } from "next/headers";
import { isComingSoonEnabled } from "@/lib/coming-soon";

export const metadata: Metadata = {
  metadataBase: new URL("https://k-sport.net"),
  title: { default: "K-SPORT | Cổng thông tin Karate Việt Nam", template: "%s | K-SPORT" },
  description: "Cổng thông tin giải đấu Karate và phần mềm quản lý, điều hành giải K-SPORT.",
  icons: { icon: "/k-sport-favicon.svg" },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "K-SPORT",
    url: "https://k-sport.net",
    title: "K-SPORT | Cổng thông tin Karate Việt Nam",
    description: "Cổng thông tin giải đấu Karate và phần mềm quản lý, điều hành giải K-SPORT.",
  },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const isComingSoonRequest = (await headers()).get("x-ksport-coming-soon") === "1";
  const showGlobalUtilities = !(isComingSoonEnabled() && isComingSoonRequest);
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body id="top">
        <a className="skip-link" href="#main-content">Chuyển đến nội dung chính</a>
        {showGlobalUtilities ? <SplashScreen /> : null}
        {showGlobalUtilities ? <AnalyticsTracker /> : null}
        {children}
        {showGlobalUtilities ? <CookieConsentBanner /> : null}
      </body>
    </html>
  );
}
