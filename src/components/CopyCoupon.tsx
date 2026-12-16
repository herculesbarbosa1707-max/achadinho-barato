"use client";

import { useState } from "react";

/**
 * Selo de cupom com código + botão copiar.
 * Só renderiza quando existe código real cadastrado — nunca inventar cupom.
 */
export default function CopyCoupon({
  code,
  note,
  compact = false,
}: {
  code: string;
  note?: string | null;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const clean = code.trim();
  if (!clean) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span
      className="coupon-box"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        flexWrap: "wrap",
        background: "#fff7ed",
        border: "1.5px dashed #f97316",
        borderRadius: 10,
        padding: compact ? "5px 9px" : "9px 12px",
        fontSize: compact ? 12.5 : 14,
        fontWeight: 800,
        color: "#9a3412",
      }}
    >
      <span>🎟️ Tem cupom: <b style={{ letterSpacing: ".03em" }}>{clean}</b></span>
      {note?.trim() ? <span style={{ fontWeight: 600 }}>({note.trim()})</span> : null}
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar cupom ${clean}`}
        style={{
          border: "none",
          cursor: "pointer",
          background: copied ? "#16a34a" : "#f97316",
          color: "#fff",
          fontWeight: 800,
          fontSize: compact ? 12 : 13,
          borderRadius: 999,
          padding: "4px 10px",
        }}
      >
        {copied ? "✅ Copiado!" : "Copiar"}
      </button>
    </span>
  );
}
