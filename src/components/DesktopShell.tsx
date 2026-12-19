"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Smartphone, X } from "lucide-react";
import { BrandMark } from "./BrandMark";

interface DesktopShellProps {
  children: ReactNode;
  roomCode?: string;
  primaryLabel?: string;
}

const noopSubscribe = () => () => {};

export function DesktopShell({
  children,
  roomCode,
  primaryLabel = "Daniel",
}: DesktopShellProps) {
  const href = useSyncExternalStore(
    noopSubscribe,
    () => window.location.href,
    () => ""
  );
  const [showMirror, setShowMirror] = useState(false);

  let isMirror = false;
  let currentUrl = "";
  let mirrorUrl = "";

  if (href) {
    try {
      const params = new URL(href).searchParams;
      isMirror = params.get("mirror") === "1";

      const base = new URL(href);
      base.searchParams.delete("mirror");
      base.searchParams.delete("guest");
      currentUrl = base.toString();

      const mUrl = new URL(base.toString());
      mUrl.searchParams.set("mirror", "1");
      mUrl.searchParams.set("guest", "Nadia");
      mirrorUrl = mUrl.toString();
    } catch {
      // Ignore malformed URL
    }
  }

  return (
    <div
      className="pr-desk-root w-full"
      data-mirror={isMirror ? "true" : "false"}
    >
      <div className="lg:min-h-dvh lg:flex lg:flex-wrap lg:items-center lg:justify-center lg:gap-7 lg:px-6 lg:py-6">
        {/* Primary phone (always mounted in exact same slot so mirror toggle never resets state) */}
        <div className="flex flex-col items-center">
          {showMirror && !isMirror ? (
            <span className="hidden lg:block mb-2 text-[11.5px] font-medium tracking-[0.02em] text-[#63625E]">
              Phone 1 · {primaryLabel}
            </span>
          ) : null}
          <div className="pr-phone-frame">
            <div className="pr-phone-viewport passroom-scroll">{children}</div>
          </div>
        </div>

        {/* Optional live 2nd phone mirror (desktop only) */}
        {!isMirror && showMirror && mirrorUrl ? (
          <div className="hidden lg:flex flex-col items-center">
            <span className="mb-2 text-[11.5px] font-medium tracking-[0.02em] text-[#63625E]">
              Phone 2 · Nadia
            </span>
            <div className="w-[390px] h-[min(844px,90dvh)] rounded-[32px] border-[7px] border-[#1F1F22] shadow-[0_20px_50px_-24px_rgba(24,24,27,0.28),0_4px_12px_rgba(24,24,27,0.08)] overflow-hidden bg-[#F7F6F2]">
              <iframe
                key={mirrorUrl}
                src={mirrorUrl}
                title="Second phone mirror"
                className="w-full h-full border-0 bg-[#F7F6F2]"
              />
            </div>
          </div>
        ) : null}

        {/* Minimal desktop companion rail */}
        {!isMirror ? (
          <aside className="pr-companion hidden lg:flex flex-col gap-5 w-[256px] shrink-0">
            <div className="flex items-center gap-2.5">
              <BrandMark size={28} />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tracking-[-0.015em] text-[#18181B]">
                  PassRoom
                </p>
                <p className="text-[12px] text-[#63625E]">
                  Mobile-first preview
                </p>
              </div>
            </div>

            {currentUrl ? (
              <div
                className="bg-white rounded-[14px] p-4 flex flex-col items-center text-center"
                style={{
                  border: "1px solid #E4E2DC",
                  boxShadow: "0 1px 1px rgba(0,0,0,0.03)",
                }}
              >
                <QRCodeSVG
                  value={currentUrl}
                  size={156}
                  bgColor="#FFFFFF"
                  fgColor="#18181B"
                  level="M"
                  includeMargin={false}
                />
                <p className="mt-3 text-[12.5px] font-medium text-[#18181B]">
                  Scan on your phone to sync live
                </p>
                {roomCode ? (
                  <p className="mt-1.5 font-mono tabular-nums text-[22px] font-semibold tracking-[0.16em] text-[#145343]">
                    {roomCode}
                  </p>
                ) : null}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShowMirror((prev) => !prev)}
              className="min-h-[48px] w-full rounded-[10px] px-4 inline-flex items-center justify-center gap-2 text-[14px] font-semibold transition-transform active:scale-[0.985]"
              style={
                showMirror
                  ? {
                      backgroundColor: "#FFFFFF",
                      color: "#18181B",
                      border: "1px solid #E4E2DC",
                    }
                  : {
                      backgroundColor: "#145343",
                      color: "#FFFFFF",
                    }
              }
            >
              {showMirror ? (
                <>
                  <X className="w-4 h-4" strokeWidth={2} />
                  <span>Close 2nd Phone</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-4 h-4" strokeWidth={1.9} />
                  <span>Open 2nd Phone Mirror</span>
                </>
              )}
            </button>

            <p className="text-[12px] leading-relaxed text-[#63625E]">
              Tap a vote or claim an item on one phone to watch the other update immediately.
            </p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
