import { redirect } from "next/navigation";
import { HomeHero } from "@/components/home/home-hero";
import { HomeLiveCenter } from "@/components/home/home-live-center";
import { HomeTournaments } from "@/components/home/home-tournaments";
import { HomeSoftware } from "@/components/home/home-software";
import { HomeWhyKsport } from "@/components/home/home-why-ksport";
import { HomeLeaderboard } from "@/components/home/home-leaderboard";
import { HomeNews } from "@/components/home/home-news";
import { HomeTrustedClubs } from "@/components/home/home-trusted-clubs";
import { SponsorsSection } from "@/components/sponsors-section";
import { HomeCta } from "@/components/home/home-cta";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HomeMotion } from "@/components/home-motion";
import { getTrustedClubsConfig } from "@/lib/trusted-clubs";
import {
  getAthletes,
  getBanners,
  getEvents,
  getNews,
  getRanking,
  getSchedule,
  isCurrentOrUpcomingMatch,
  sortEvents,
  sortMatches,
} from "@/lib/public-data";

export const revalidate = 30;

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
} = {}) {
  const params = await searchParams;
  const rawCode = params?.code;
  const code = typeof rawCode === "string" ? rawCode.trim() : Array.isArray(rawCode) ? rawCode[0]?.trim() : "";
  if (code) {
    const rawTournament = params?.tournament;
    const tournament = typeof rawTournament === "string" ? rawTournament.trim() : Array.isArray(rawTournament) ? rawTournament[0]?.trim() : "";
    const query = tournament ? `?tournament=${encodeURIComponent(tournament)}` : "";
    redirect(`/athletes/${encodeURIComponent(code)}${query}`);
  }

  const [events, matches, news, ranking, banners, athletes] = await Promise.all([
    getEvents(),
    getSchedule(),
    getNews(),
    getRanking(),
    getBanners(),
    getAthletes(),
  ]);

  const nonTestEvents = events.filter(
    (event) => !(event.name.trim().toLowerCase() === "test" && !event.location.trim())
  );
  const orderedEvents = sortEvents(nonTestEvents.length > 0 ? nonTestEvents : events);

  // Exclude matches from ended events and only keep live or upcoming matches
  const endedEventSlugs = new Set(
    events.filter((event) => event.status === "Đã kết thúc").map((event) => event.slug)
  );
  const endedEventNames = new Set(
    events.filter((event) => event.status === "Đã kết thúc").map((event) => event.name)
  );

  // Only show active, ongoing, or upcoming matches (never past or ended matches) in the Live Arena Center
  const liveOrUpcomingMatches = matches.filter((match) => {
    if (match.eventSlug && endedEventSlugs.has(match.eventSlug)) return false;
    if (match.eventName && endedEventNames.has(match.eventName)) return false;
    return isCurrentOrUpcomingMatch(match);
  });

  const sortedMatches = sortMatches(liveOrUpcomingMatches);
  const featuredAthlete = athletes.length > 0 ? athletes[0] : null;
  const trustedClubsConfig = getTrustedClubsConfig();

  return (
    <>
      <HomeMotion />
      <SiteHeader />
      <main id="main-content" className="modern-home-main">
        {/* 1. Hero Section: Banner Slider, High-Impact Messaging & Active Tournament Spotlight */}
        <HomeHero events={orderedEvents} banners={banners} />

        {/* 2. Live Tatami Arena: Real-time match filter tabs, Aka vs Ao cards, live score */}
        <HomeLiveCenter matches={sortedMatches} />

        {/* 3. National Tournaments Hub: Featured event spotlight + upcoming tournament calendar */}
        <HomeTournaments events={orderedEvents} />

        {/* 4. K-SPORT Software Suite: 4 Core pillars + Interactive digital Tatami scoreboard console */}
        <HomeSoftware />

        {/* 5. Why K-SPORT: Value proposition for Organizers, Clubs & Referees */}
        <HomeWhyKsport />

        {/* 6. Leaderboard & Spotlight: Top 5 ranking points + Interactive athlete spotlight */}
        <HomeLeaderboard ranking={ranking} athletes={athletes} featuredAthlete={featuredAthlete} />

        {/* 7. Karate News & Professional Media: Editorial lead story + side articles */}
        <HomeNews news={news} />

        {/* 8. Trusted Clubs & Dojos (Configurable in Admin) */}
        <HomeTrustedClubs config={trustedClubsConfig} />

        {/* 9. Chỉ hiển thị khi đã có nhà tài trợ thật */}
        <SponsorsSection />

        {/* 10. Tournament Organizer Call To Action: Partnering with federations & clubs */}
        <HomeCta />
      </main>
      <SiteFooter />
    </>
  );
}
