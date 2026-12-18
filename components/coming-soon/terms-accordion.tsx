"use client";

import { useState } from "react";

export function TermsAccordion({ terms }: { terms: readonly string[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="cs-terms-box">
      <button
        type="button"
        className="cs-terms-toggle"
        aria-expanded={expanded}
        aria-controls="cs-terms-panel"
        onClick={() => setExpanded((prev) => !prev)}
      >
        <div>
          <strong>Điều khoản áp dụng</strong>
          <span>
            {expanded
              ? "Thu gọn 10 quy định áp dụng bảng giá & ưu đãi"
              : `Xem chi tiết ${terms.length} điều khoản áp dụng (phạm vi, công tác phí & điều kiện ưu đãi)`}
          </span>
        </div>
        <span className={`cs-terms-chevron ${expanded ? "is-open" : ""}`} aria-hidden="true">
          ▾
        </span>
      </button>

      <div id="cs-terms-panel" className={`cs-terms-panel ${expanded ? "is-open" : ""}`}>
        <ol className="cs-terms-list">
          {terms.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

