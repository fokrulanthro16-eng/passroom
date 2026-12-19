"use client";

import { useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  FileText,
  Link2,
  MessageCircle,
  RotateCcw,
  Share2,
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { buildSummaryText } from "@/lib/sanitize";
import type { Room } from "@/lib/types";

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  room: Room;
  onResetDemo?: () => Promise<void>;
}

type CopiedKey = "code" | "link" | "summary" | null;

const noopSubscribe = () => () => {};

export function ShareSheet({
  open,
  onClose,
  room,
  onResetDemo,
}: ShareSheetProps) {
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => ""
  );
  const canNativeShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false
  );

  const [copied, setCopied] = useState<CopiedKey>(null);
  const [resetting, setResetting] = useState(false);

  const shareUrl = origin ? `${origin}/room/${room.code}` : "";

  const markCopied = (key: CopiedKey) => {
    setCopied(key);
    window.setTimeout(() => {
      setCopied((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const copyText = async (text: string, key: CopiedKey) => {
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        markCopied(key);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const summaryText = buildSummaryText(room, shareUrl);
  const waHref = `https://wa.me/?text=${encodeURIComponent(
    `${room.title}\nRoom code: ${room.code}\n${shareUrl}`
  )}`;

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: room.title,
        text: `${room.title} — Join with code ${room.code}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleReset = async () => {
    if (!onResetDemo) return;
    setResetting(true);
    try {
      await onResetDemo();
      onClose();
    } finally {
      setResetting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Share this room"
      subtitle={
        room.isDemo
          ? "Demo room stays open for testing."
          : "Anyone with the code can open it. Clears in 24h."
      }
    >
      <div className="flex flex-col items-center gap-4 pb-1">
        {shareUrl ? (
          <div
            className="p-3.5 rounded-[14px] bg-white"
            style={{ border: "var(--pr-border-w) solid var(--pr-divider)" }}
          >
            <QRCodeSVG
              value={shareUrl}
              size={168}
              bgColor="#FFFFFF"
              fgColor="#18181B"
              level="M"
              includeMargin={false}
            />
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => copyText(room.code, "code")}
          className="pr-btn-secondary w-full rounded-[12px] px-4 py-2.5 flex items-center justify-between gap-3"
        >
          <span className="text-left">
            <span className="block text-[11.5px] font-medium text-[var(--pr-ink-secondary)]">
              Room code
            </span>
            <span className="block font-mono tabular-nums text-[22px] font-semibold tracking-[0.14em] text-[var(--pr-ink)]">
              {room.code}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--pr-accent)]">
            {copied === "code" ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.25} />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={1.85} />
                Copy
              </>
            )}
          </span>
        </button>

        <div className="w-full grid grid-cols-1 gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copyText(shareUrl, "link")}
              className="pr-btn-secondary rounded-[10px] px-3 flex items-center justify-center gap-2 text-[14px] font-medium"
            >
              {copied === "link" ? (
                <Check className="w-4 h-4 text-[var(--pr-accent)]" strokeWidth={2.25} />
              ) : (
                <Link2 className="w-4 h-4" strokeWidth={1.85} />
              )}
              <span>{copied === "link" ? "Copied" : "Copy link"}</span>
            </button>

            <button
              type="button"
              onClick={() => copyText(summaryText, "summary")}
              className="pr-btn-secondary rounded-[10px] px-3 flex items-center justify-center gap-2 text-[14px] font-medium"
            >
              {copied === "summary" ? (
                <Check className="w-4 h-4 text-[var(--pr-accent)]" strokeWidth={2.25} />
              ) : (
                <FileText className="w-4 h-4" strokeWidth={1.85} />
              )}
              <span>{copied === "summary" ? "Copied" : "Copy summary"}</span>
            </button>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="pr-btn-primary w-full rounded-[10px] px-4 flex items-center justify-center gap-2 text-[14.5px] font-semibold"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={2} />
            <span>Share on WhatsApp</span>
          </a>

          {canNativeShare ? (
            <button
              type="button"
              onClick={handleNativeShare}
              className="pr-btn-secondary w-full rounded-[10px] px-4 flex items-center justify-center gap-2 text-[14px] font-medium"
            >
              <Share2 className="w-4 h-4" strokeWidth={1.85} />
              <span>More share options</span>
            </button>
          ) : null}
        </div>

        {room.isDemo && onResetDemo ? (
          <div className="w-full pt-2 pr-divider-t mt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="pr-tap w-full rounded-[10px] flex items-center justify-center gap-2 text-[13.5px] font-medium text-[var(--pr-ink-secondary)] hover:text-[var(--pr-ink)] hover:bg-[#F2F0EA] disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{resetting ? "Resetting..." : "Reset demo room"}</span>
            </button>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
