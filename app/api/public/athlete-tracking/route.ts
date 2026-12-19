import { NextResponse } from "next/server";
import {
  getAthletes,
  getRanking,
  getSchedule,
  groupAthletesForDirectory,
  sortMatches,
} from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = (searchParams.get("name") || "").trim().toLocaleLowerCase("vi");
  const club = (searchParams.get("club") || "").trim().toLocaleLowerCase("vi");

  if (!name) {
    return NextResponse.json({ error: "Missing name parameter" }, { status: 400 });
  }

  try {
    const [athletes, schedule, ranking] = await Promise.all([
      getAthletes(),
      getSchedule(),
      getRanking(),
    ]);

    const directory = groupAthletesForDirectory(athletes);
    const matchedProfile = directory.find((a) => {
      const nameMatch = a.name.trim().toLocaleLowerCase("vi") === name;
      if (!nameMatch) return false;
      if (!club) return true;
      const aClub = (a.club || "").trim().toLocaleLowerCase("vi");
      return aClub.includes(club) || club.includes(aClub);
    });

    if (!matchedProfile) {
      return NextResponse.json({
        found: false,
        matches: [],
        medals: { gold: 0, silver: 0, bronze: 0 },
        entries: [],
      });
    }

    const sourceIds = new Set(matchedProfile.sourceIds);
    const matches = sortMatches(
      schedule.filter(
        (m) =>
          (m.redAthleteId && sourceIds.has(m.redAthleteId)) ||
          (m.blueAthleteId && sourceIds.has(m.blueAthleteId))
      )
    );

    const entries = ranking.filter((r) => sourceIds.has(r.athleteId));
    const medals = entries.reduce(
      (acc, r) => ({
        gold: acc.gold + (r.medals?.gold ?? 0),
        silver: acc.silver + (r.medals?.silver ?? 0),
        bronze: acc.bronze + (r.medals?.bronze ?? 0),
      }),
      { gold: 0, silver: 0, bronze: 0 }
    );

    return NextResponse.json(
      {
        found: true,
        athleteId: matchedProfile.id,
        name: matchedProfile.name,
        club: matchedProfile.club,
        medals,
        entries: entries.map((e) => ({
          eventName: e.eventName,
          eventSlug: e.eventSlug,
          category: e.category,
          rank: e.rank,
          points: e.points,
          medals: e.medals,
        })),
        matches: matches.slice(0, 20),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch tracking" },
      { status: 500 }
    );
  }
}

