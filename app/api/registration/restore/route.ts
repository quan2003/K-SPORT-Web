import { NextResponse } from "next/server";
import { fetchTournamentSubmissions } from "@/lib/registration-supabase";

type RestoreBody = {
  tournamentId?: string;
  clubName?: string;
  clubId?: string;
  coachName?: string;
};

function normalizeLookupKey(value: string): string {
  return String(value || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RestoreBody;
    const tournamentId = String(body.tournamentId || "").trim();
    const clubName = String(body.clubName || "").trim();
    const clubId = String(body.clubId || "").trim();
    const coachName = String(body.coachName || "").trim();

    if (!tournamentId || !clubName) {
      return NextResponse.json(
        { message: "Vui lòng nhập Tên CLB / Đơn vị đã nộp để khôi phục." },
        { status: 400 },
      );
    }

    const submissions = await fetchTournamentSubmissions(tournamentId);
    const targetClubKey = normalizeLookupKey(clubName);

    const parsedSubmissions = submissions.map((row) => {
      const data =
        typeof row.data === "string"
          ? (JSON.parse(row.data) as typeof row.data)
          : row.data;
      return { row, data };
    });

    const match =
      (clubId
        ? parsedSubmissions.find(
            ({ row, data }) =>
              data?.clubId === clubId &&
              normalizeLookupKey(row.club_name || data?.clubName || "") === targetClubKey,
          )
        : undefined) ||
      parsedSubmissions.find(
        ({ row, data }) =>
          normalizeLookupKey(row.club_name || data?.clubName || "") === targetClubKey,
      );

    if (!match) {
      return NextResponse.json(
        {
          message: `Chưa tìm thấy danh sách đã nộp của "${clubName}" trên hệ thống giải này.`,
        },
        { status: 404 },
      );
    }

    const { row, data } = match;
    const inputCoachKey = normalizeLookupKey(coachName);
    const savedCoachKey = normalizeLookupKey(
      data?.coachName && data.coachName !== "Chưa cập nhật" ? data.coachName : "",
    );
    const savedLeaderKey = normalizeLookupKey(data?.teamLeaderName || "");

    const clubIdMatches = Boolean(clubId && data?.clubId && clubId === data.clubId);
    const coachMatches = Boolean(
      inputCoachKey &&
        ((savedCoachKey && inputCoachKey === savedCoachKey) ||
          (savedLeaderKey && inputCoachKey === savedLeaderKey)),
    );

    if (!clubIdMatches && !coachMatches) {
      return NextResponse.json(
        {
          message:
            "Để bảo mật, vui lòng nhập đúng Tên CLB và tên HLV chính (hoặc Trưởng đoàn) đã nộp, rồi bấm Tải lại danh sách đã nộp.",
        },
        { status: 403 },
      );
    }

    return NextResponse.json({
      ok: true,
      clubName: row.club_name || data?.clubName || clubName,
      clubId: data?.clubId || clubId || "",
      teamLeaderName: data?.teamLeaderName || "",
      coachName:
        data?.coachName && data.coachName !== "Chưa cập nhật" ? data.coachName : "",
      additionalCoaches: Array.isArray(data?.additionalCoaches)
        ? data.additionalCoaches
        : [],
      athletes: Array.isArray(data?.athletes) ? data.athletes : [],
      localTime: data?.updated_at_local || "",
    });
  } catch (err) {
    return NextResponse.json(
      { message: err instanceof Error ? err.message : "Không thể khôi phục danh sách." },
      { status: 500 },
    );
  }
}

