"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { RoomAudio } from "./audio";

const controls = "a[href],button:not(:disabled),summary,#skills li";

const PortfolioAudio = createContext<ReturnType<typeof useAudioEngine> | null>(null);

// Keep the same unlocked context when a visitor follows an internal link.
export function PortfolioAudioProvider({ children }: { children: ReactNode }) {
  const value = useAudioEngine();
  return <PortfolioAudio.Provider value={value}>{children}</PortfolioAudio.Provider>;
}

export function usePortfolioAudio() {
  const value = useContext(PortfolioAudio);
  if (!value) throw new Error("Missing PortfolioAudioProvider");
  return value;
}

function useAudioEngine() {
  const pathname = usePathname();
  const audio = useRef<RoomAudio | null>(null);
  const [roomAudio, setRoomAudio] = useState<RoomAudio | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);

  useEffect(() => {
    const engine = new RoomAudio();
    audio.current = engine;
    try {
      const saved = JSON.parse(localStorage.getItem("lucky-audio") || "{}");
      engine.sound = typeof saved?.sound === "boolean" ? saved.sound : true;
      engine.music = typeof saved?.music === "boolean" ? saved.music : true;
    } catch { /* Keep defaults when storage is unavailable. */ }
    const ready = requestAnimationFrame(() => {
      setAudioEnabled(engine.sound || engine.music);
      setRoomAudio(engine);
      // Try on load. Browsers that suspend Web Audio will need a real gesture.
      if (engine.music) engine.unlock();
    });
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const unlock = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-room-audio]")) return;
      if (event instanceof KeyboardEvent &&
        (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing)) return;
      // Enable the existing score from anywhere on the page, including navigation.
      engine.unlock(engine.arcade || (target instanceof Element && !!target.closest("#playable-room")));
    };
    const control = (target: EventTarget | null) => {
      if (engine.arcade || !(target instanceof Element) ||
        target.closest("#playable-room,[data-room-audio],[data-comic-turn]")) return;
      return target.closest(controls);
    };
    let lastHover = -Infinity;
    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.buttons || event.timeStamp - lastHover < 120) return;
      const element = control(event.target);
      if (!element || element.hasAttribute("data-level") ||
        (event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) return;
      lastHover = event.timeStamp;
      // A hover alone must never create or resume an AudioContext.
      engine.effect("hover");
    };
    const click = (event: MouseEvent) => {
      // A click can arrive without a pointerdown, e.g. from assistive technology.
      unlock(event);
      if (control(event.target)) void engine.feedback("press");
    };
    window.addEventListener("pointerdown", unlock, { ...options, capture: true });
    window.addEventListener("pointerup", event => {
      if (event.pointerType !== "mouse") unlock(event);
    }, { ...options, capture: true });
    window.addEventListener("keydown", unlock, { ...options, capture: true });
    window.addEventListener("pointerover", hover, options);
    window.addEventListener("click", click, { ...options, capture: true });
    window.addEventListener("comic-turn", () => void engine.feedback("turn"), options);
    document.addEventListener("visibilitychange", engine.visibility, options);
    window.addEventListener("blur", engine.visibility, options);
    window.addEventListener("focus", engine.visibility, options);
    return () => {
      listeners.abort();
      cancelAnimationFrame(ready);
      engine.dispose();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = audio.current;
    if (!engine) return;
    const room = pathname === "/" && document.getElementById("playable-room");
    if (!room) {
      engine.configure({ exploring: pathname !== "/arcade" });
      return;
    }
    // Keep the music boundary independent of the animation's preload margin.
    engine.configure({ exploring: room.getBoundingClientRect().bottom < 0 });
    const observer = new IntersectionObserver(entries => {
      // A deep link can scroll past the room before its first observation is delivered.
      const entry = entries[entries.length - 1];
      engine.configure({ exploring: !entry.isIntersecting && entry.boundingClientRect.bottom < 0 });
    });
    observer.observe(room);
    return () => observer.disconnect();
  }, [pathname]);

  function toggleAudio() {
    const engine = audio.current;
    if (!engine) return;
    const enabled = !(engine.sound || engine.music);
    engine.configure({ sound: enabled, music: enabled });
    setAudioEnabled(enabled);
    try {
      localStorage.setItem("lucky-audio", JSON.stringify({ sound: engine.sound, music: engine.music }));
    } catch { /* Preferences still apply for this visit. */ }
    if (enabled) {
      engine.unlock();
      void engine.feedback("discover");
    }
  }

  return { audio, roomAudio, audioEnabled, setAudioEnabled, toggleAudio };
}
