"use client";

import { useEffect, useState } from "react";

type Remaining = { days: number; hours: number; minutes: number; seconds: number; elapsed: boolean };

function getRemaining(target: string): Remaining {
  const distance = new Date(target).getTime() - Date.now();
  if (distance <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, elapsed: true };
  return {
    days: Math.floor(distance / 86_400_000),
    hours: Math.floor((distance / 3_600_000) % 24),
    minutes: Math.floor((distance / 60_000) % 60),
    seconds: Math.floor((distance / 1_000) % 60),
    elapsed: false,
  };
}

export function Countdown({ target }: { target: string }) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(getRemaining(target));
    tick();
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, [target]);

  if (remaining?.elapsed) {
    return (
      <p className="cs-final-message" role="status" aria-live="polite">
        K-SPORT đang hoàn tất các bước chuẩn bị cuối cùng
      </p>
    );
  }

  const units = [
    [remaining?.days, "Ngày"],
    [remaining?.hours, "Giờ"],
    [remaining?.minutes, "Phút"],
    [remaining?.seconds, "Giây"],
  ] as const;

  return (
    <div
      className="cs-countdown"
      aria-label="Thời gian còn lại đến ngày ra mắt"
      role="timer"
      aria-live="off"
    >
      {units.map(([value, label]) => {
        const display = value === undefined ? "--" : String(value).padStart(2, "0");
        return (
          <div className="cs-time" key={label}>
            <strong key={display} className="cs-digit-tick">
              {display}
            </strong>
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}
