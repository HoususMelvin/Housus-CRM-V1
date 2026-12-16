"use client";

import { useEffect } from "react";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/**
 * Deterrent-level frontend content protection for public marketing pages:
 * - Blocks right-click / mobile long-press context menu outside form fields
 * - Blocks dragging images, videos, SVGs, and canvases
 * - Blocks common save/source shortcuts (Ctrl/Cmd+S, Ctrl/Cmd+U)
 * Mounted only in PublicLayout so CRM agents in /dashboard and /admin are unaffected.
 */
export function ContentProtection() {
  useEffect(() => {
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
      if (isEditableTarget(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "s" || key === "u") {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
