"use client";

import { Volume2, VolumeX } from "lucide-react";
import { usePortfolioAudio } from "./usePortfolioAudio";

export function SoundControl({ enabled, ready, toggle }: { enabled: boolean; ready: boolean; toggle: () => void }) {
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button type="button" data-room-audio disabled={!ready} onClick={toggle}
      aria-label="Music and sound effects" aria-pressed={enabled}
      title={enabled ? "Mute music and sound effects" : "Enable music and sound effects"}>
      <Icon size={19} aria-hidden="true"/>
    </button>
  );
}

export function JournalAudio() {
  const { roomAudio, audioEnabled, toggleAudio } = usePortfolioAudio();
  return <SoundControl ready={!!roomAudio} enabled={audioEnabled} toggle={toggleAudio}/>;
}
