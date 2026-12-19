"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

function getSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function useSpeech(): {
  supported: boolean;
  speakingId: string | null;
  toggleSpeak: (id: string, text: string) => void;
  stop: () => void;
} {
  const supported = useSyncExternalStore(
    noopSubscribe,
    getSpeechSupported,
    () => false
  );
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setSpeakingId(null);
  }, []);

  const toggleSpeak = useCallback(
    (id: string, text: string) => {
      if (!supported) return;
      try {
        if (speakingId === id) {
          window.speechSynthesis.cancel();
          setSpeakingId(null);
          return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.94;
        utterance.pitch = 1;
        utterance.onend = () => {
          setSpeakingId((prev) => (prev === id ? null : prev));
        };
        utterance.onerror = () => {
          setSpeakingId((prev) => (prev === id ? null : prev));
        };
        setSpeakingId(id);
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingId(null);
      }
    },
    [supported, speakingId]
  );

  return { supported, speakingId, toggleSpeak, stop };
}
