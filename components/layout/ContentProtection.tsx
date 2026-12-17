"use client";

import { useEffect, useRef, useState } from "react";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

const SCREENSHOT_FLASH_MS = 1500;

/**
 * Best-effort browser-level content & screenshot deterrent:
 * - Blocks right-click / mobile long-press context menu outside form fields
 * - Blocks dragging images, videos, and canvases
 * - Blocks save, view-source, print, and common screenshot shortcuts (PrintScreen, Cmd/Ctrl+P, Cmd+Shift+3/4/5)
 * - Activates a privacy curtain when the tab/app is backgrounded (visibilitychange) or a capture shortcut is detected
 * Note: OS-level and hardware screenshots cannot be technically blocked by web browsers.
 */
export function ContentProtection() {
  const [shielded, setShielded] = useState(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const triggerFlashShield = () => {
      setShielded(true);
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      flashTimerRef.current = window.setTimeout(() => {
        if (!document.hidden) {
          setShielded(false);
        }
        flashTimerRef.current = null;
      }, SCREENSHOT_FLASH_MS);
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const onDragStart = (e: DragEvent) => {
      const el = e.target;
      if (
        el instanceof HTMLElement &&
        (el.tagName === "IMG" ||
          el.tagName === "VIDEO" ||
          el.tagName === "CANVAS" ||
          el.closest("picture, img, video"))
      ) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if (e.key === "PrintScreen") {
        e.preventDefault();
        triggerFlashShield();
        navigator.clipboard?.writeText?.("").catch(() => {});
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.shiftKey && (key === "3" || key === "4" || key === "5" || key === "s")) {
        e.preventDefault();
        triggerFlashShield();
        return;
      }

      if (isEditableTarget(e.target)) return;

      if (mod && (key === "s" || key === "u" || key === "p")) {
        e.preventDefault();
        if (key === "p") triggerFlashShield();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        triggerFlashShield();
        navigator.clipboard?.writeText?.("").catch(() => {});
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        setShielded(true);
      } else if (flashTimerRef.current === null) {
        setShielded(false);
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  if (!shielded) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-ivory/95 backdrop-blur-2xl select-none"
    >
      <p className="font-display text-xs uppercase tracking-[0.2em] text-navy/70">
        Protected View
      </p>
    </div>
  );
}
