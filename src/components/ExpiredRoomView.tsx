"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "./BrandMark";

interface ExpiredRoomViewProps {
  kind: "not-found" | "expired";
  code: string;
}

export function ExpiredRoomView({ kind, code }: ExpiredRoomViewProps) {
  const isExpired = kind === "expired";

  return (
    <main className="min-h-dvh flex flex-col px-5 py-8 justify-between">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="pr-tap inline-flex items-center gap-2 text-[14.5px] font-medium text-[var(--pr-ink)]"
        >
          <BrandMark size={24} />
          <span>PassRoom</span>
        </Link>
      </header>

      <section className="my-auto py-12">
        <p
          className="inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-semibold font-mono tabular-nums mb-4"
          style={{
            backgroundColor: "var(--pr-alert-bg)",
            color: "var(--pr-alert-ink)",
          }}
        >
          {isExpired ? `ROOM ${code} · EXPIRED` : `ROOM ${code || "----"}`}
        </p>

        <h1 className="pr-text-title text-[26px] font-semibold tracking-[-0.025em] leading-tight text-[var(--pr-ink)]">
          {isExpired ? "This room has cleared." : "Room not found."}
        </h1>
        <p className="pr-text-body mt-2.5 text-[15px] leading-relaxed text-[var(--pr-ink-secondary)]">
          {isExpired
            ? "PassRoom links close automatically after 24 hours so old plans never pile up."
            : "Check the 4-digit code or start a fresh 24-hour room in a few seconds."}
        </p>

        <div className="mt-7 flex flex-col gap-2.5">
          <Link
            href="/"
            className="pr-btn-primary w-full rounded-[10px] inline-flex items-center justify-center text-[15px] font-semibold"
          >
            Start a new room
          </Link>
          <Link
            href="/room/DEMO"
            className="pr-btn-secondary w-full rounded-[10px] inline-flex items-center justify-center gap-2 text-[14.5px] font-medium"
          >
            <ArrowLeft className="w-4 h-4 rotate-180" strokeWidth={1.85} />
            <span>Open live demo room</span>
          </Link>
        </div>
      </section>

      <footer className="text-[12.5px] text-[var(--pr-ink-secondary)]">
        No accounts. Clears automatically in 24 hours.
      </footer>
    </main>
  );
}
