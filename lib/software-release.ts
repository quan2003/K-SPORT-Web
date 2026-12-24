/**
 * K-SPORT Official Software Release Information
 * Maintained internally for official K-SPORT tournament distribution.
 */

export const SOFTWARE_RELEASE = {
  version: "3.0.16",
  tag: "v3.0.16",
  releaseDate: "24/12/2026",
  downloadWindows: "https://api.k-sport.net/api/download?os=windows",
  downloadMac: "https://api.k-sport.net/api/download?os=mac",
  downloadLinux: "https://api.k-sport.net/api/download?os=linux",
  platforms: [
    {
      id: "windows",
      name: "Windows",
      fullName: "K-SPORT for Windows",
      badge: "Bản cài đặt tiêu chuẩn (Khuyên dùng)",
      fileType: "Setup .exe (64-bit)",
      size: "92 MB",
      osRequirement: "Windows 10 / 11 (64-bit)",
      desc: "Chạy máy chủ thảm đấu, xuất màn hình LED phụ chuẩn tỉ lệ 16:9, điều phối bốc thăm và xuất biên bản thi đấu.",
      downloadUrl: "https://api.k-sport.net/api/download?os=windows",
      recommended: true,
    },
    {
      id: "mac",
      name: "macOS",
      fullName: "K-SPORT for Mac",
      badge: "Apple Silicon & Intel",
      fileType: "Apple Disk Image (.dmg)",
      size: "122 MB",
      osRequirement: "macOS 12 Monterey trở lên (Chip M1–M4 & Intel)",
      desc: "Dành cho máy tính MacBook, iMac của ban tổ chức. Kéo thả vào Applications để sử dụng ngay.",
      downloadUrl: "https://api.k-sport.net/api/download?os=mac",
      recommended: false,
    },
    {
      id: "linux",
      name: "Linux",
      fullName: "K-SPORT for Linux",
      badge: "Ubuntu & Debian",
      fileType: "Linux AppImage (.AppImage)",
      size: "131 MB",
      osRequirement: "Ubuntu 20.04+, Debian, Fedora",
      desc: "Chạy trực tiếp dạng standalone không cần cài đặt. Phù hợp cho các hệ thống máy trạm Linux tại nhà thi đấu.",
      downloadUrl: "https://api.k-sport.net/api/download?os=linux",
      recommended: false,
    },
  ],
} as const;

/** Resolve the latest public release on the server without exposing GitHub to the browser. */
export async function getSoftwareRelease() {
  const repo = process.env.GITHUB_RELEASE_REPO || "quan2003/Karate-Manager";
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "K-SPORT-Web",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers,
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return SOFTWARE_RELEASE;

    const data = await response.json();
    return {
      ...SOFTWARE_RELEASE,
      version: data.tag_name ? data.tag_name.replace(/^v/, "") : SOFTWARE_RELEASE.version,
      tag: data.tag_name || SOFTWARE_RELEASE.tag,
      releaseDate: data.published_at
        ? new Date(data.published_at).toLocaleDateString("vi-VN")
        : SOFTWARE_RELEASE.releaseDate,
    };
  } catch {
    return SOFTWARE_RELEASE;
  }
}
