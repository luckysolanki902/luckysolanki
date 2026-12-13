"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { requestJump, SPRITES, type Character } from "../GamePortfolio/character";
import { WORLD } from "../GamePortfolio/world";
import type { RoomAudio } from "../GamePortfolio/audio";
import styles from "./RoomAdventure.module.css";

const BLOCK_X = [970, 1034, 1098];
const BLOCK_Y = 575;
const TILE_SIZE = 64;
const BONUS_INDEX = 2;
const MUSHROOM_X = 1245;
const MUSHROOM_LAND_TIME = 0.78;
const PIPE_X = 1630;
const INTACT_BLOCKS = [false, false, false];

type Mushroom = "hidden" | "dropping" | "ready" | "collected";

interface RoomAdventureProps {
  getCharacter: () => Character;
  audio: RoomAudio | null;
  onEnter: () => void;
  onGrow: () => void;
  onMoveTo: (x: number, instant?: boolean) => void;
  suspended: boolean;
  reduced: boolean;
}

export function RoomAdventure({
  getCharacter, audio, onEnter, onGrow, onMoveTo, suspended, reduced,
}: RoomAdventureProps) {
  const [guideHost, setGuideHost] = useState<HTMLElement | null>(null);
  const [blocks, setBlocks] = useState(INTACT_BLOCKS);
  const [mushroom, setMushroom] = useState<Mushroom>("hidden");
  const [burst, setBurst] = useState(-1);
  const [learning, setLearning] = useState(false);
  const [notice, setNotice] = useState("");
  const broken = useRef(INTACT_BLOCKS);
  const mushroomState = useRef<Mushroom>("hidden");
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const entryTime = useRef(-1);
  const elapsed = useRef(0);
  const spawnAt = useRef(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setGuideHost(document.querySelector<HTMLElement>('[aria-label="Interactive room"]')));
    return () => {
      cancelAnimationFrame(id);
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!guideHost) return;
    const key = "lucky-room-played";
    try {
      if (localStorage.getItem(key)) return;
    } catch { /* Private browsing can disable storage. */ }
    const show = requestAnimationFrame(() => setLearning(true));
    const learned = () => {
      cancelAnimationFrame(show);
      setLearning(false);
      try { localStorage.setItem(key, "1"); } catch { /* Session only. */ }
      cleanup();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.target === guideHost && ["ArrowLeft", "ArrowRight", "ArrowUp", "KeyA", "KeyD", "KeyW"].includes(event.code)) learned();
    };
    function cleanup() {
      cancelAnimationFrame(show);
      guideHost?.removeEventListener("click", learned);
      guideHost?.removeEventListener("keydown", onKey);
      window.removeEventListener("arcade-guide", learned);
    }
    guideHost.addEventListener("click", learned);
    guideHost.addEventListener("keydown", onKey);
    window.addEventListener("arcade-guide", learned);
    return cleanup;
  }, [guideHost]);

  const say = useCallback((message: string) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(""), 4200);
  }, []);

  const updateMushroom = useCallback((next: Mushroom) => {
    mushroomState.current = next;
    setMushroom(next);
  }, []);

  const hitBlock = useCallback((index: number) => {
    if (broken.current[index]) return;
    broken.current = broken.current.map((hit, i) => hit || i === index);
    setBlocks(broken.current);
    if (index === BONUS_INDEX) {
      spawnAt.current = elapsed.current;
      updateMushroom(reduced ? "ready" : "dropping");
      audio?.cue("bonus");
      say("A mushroom! Walk into it or tap it once it lands.");
    } else {
      setBurst(index);
      audio?.cue("brick");
    }
  }, [audio, reduced, say, updateMushroom]);

  const enter = useCallback(() => {
    if (suspended || entryTime.current >= 0) return;
    onMoveTo(PIPE_X, true);
    entryTime.current = elapsed.current;
    setNotice("");
    audio?.cue("pipe");
  }, [audio, onMoveTo, suspended]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (suspended || event.target !== guideHost || !["ArrowDown", "s", "S", "Enter"].includes(event.key)) return;
      const player = getCharacter();
      if (Math.abs(player.x - PIPE_X) < 55 && player.grounded && player.z >= 122) {
        event.preventDefault();
        enter();
      }
    };
    window.addEventListener("arcade-guide", enter);
    window.addEventListener("keydown", down);

    const actor = document.querySelector<HTMLElement>('[aria-label="Lucky’s playable character"]');
    const headOf = (player: Character) => WORLD.floor - player.z - (mushroomState.current === "collected" ? 230 : 132);
    let previousHead = headOf(getCharacter());
    let raf = 0;
    let last = 0;

    const animate = (time: number) => {
      const dt = Math.min((time - (last || time)) / 1000, 0.05);
      last = time;
      if (!suspended && !document.hidden) {
        elapsed.current += dt;
        const player = getCharacter();
        const head = headOf(player);
        const underside = BLOCK_Y + TILE_SIZE;
        if (entryTime.current < 0 && player.vy > 0 && previousHead >= underside && head <= underside) {
          const index = BLOCK_X.findIndex((left, i) => !broken.current[i] && Math.abs(player.x - left - TILE_SIZE / 2) < 35);
          if (index >= 0) {
            player.vy = -65;
            hitBlock(index);
          }
        }
        previousHead = head;

        if (mushroomState.current === "dropping" && elapsed.current - spawnAt.current >= MUSHROOM_LAND_TIME) {
          updateMushroom("ready");
        }
        if (entryTime.current < 0 && mushroomState.current === "ready" && player.z < 52 && Math.abs(player.x - MUSHROOM_X) < 42) {
          updateMushroom("collected");
          onGrow();
          audio?.cue("pickup");
          say("Full size! The green pipe leads to the arcade.");
        }

        if (entryTime.current >= 0) {
          const progress = reduced ? 1 : Math.min(1, (elapsed.current - entryTime.current) / 0.8);
          const descent = progress * SPRITES.height;
          if (actor) {
            actor.style.translate = `0 ${descent}px`;
            actor.style.clipPath = `inset(0 0 ${Math.min(SPRITES.height, 10 + descent)}px 0)`;
          }
          Object.assign(player, { x: PIPE_X, z: 123, vx: 0, vy: 0, grounded: true });
          if (progress >= 1) {
            entryTime.current = -1;
            onEnter();
          }
        }
      }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => {
      if (actor) {
        actor.style.translate = "";
        actor.style.clipPath = "";
      }
      cancelAnimationFrame(raf);
      window.removeEventListener("arcade-guide", enter);
      window.removeEventListener("keydown", down);
    };
  }, [audio, enter, getCharacter, guideHost, hitBlock, onEnter, onGrow, reduced, say, suspended, updateMushroom]);

  function tapBlock(index: number) {
    if (broken.current[index] || entryTime.current >= 0) return;
    const player = getCharacter();
    if (!player.grounded) return;
    guideHost?.focus({ preventScroll: true });
    onMoveTo(BLOCK_X[index] + TILE_SIZE / 2, true);
    if (reduced) {
      hitBlock(index);
      return;
    }
    Object.assign(player, { z: 0, vy: 0, grounded: true });
    requestJump(player);
  }

  return <>
    <div className={styles.bricks} style={{ left: BLOCK_X[0], top: BLOCK_Y }}>
      {blocks.map((brokenBlock, index) => (
        <button key={index} type="button" onClick={() => tapBlock(index)} disabled={brokenBlock}
          aria-label={index === BONUS_INDEX ? "Jump to hit the mushroom bonus block" : `Jump to break brick ${index + 1}`}
          style={{ visibility: brokenBlock && index < BONUS_INDEX ? "hidden" : "visible" }}>
          <span aria-hidden="true" className={index === BONUS_INDEX ? (brokenBlock ? styles.spentTile : styles.bonusTile) : styles.brickTile}>
            {index === BONUS_INDEX && (brokenBlock ? "·" : "?")}
          </span>
        </button>
      ))}
    </div>
    {burst >= 0 && <Image unoptimized width={192} height={192} key={burst} className={styles.fragments}
      style={{ left: BLOCK_X[burst] - 20, top: BLOCK_Y }} src="/game/arcade/frames/debris.png" alt=""/>}
    {(mushroom === "dropping" || mushroom === "ready") && <button type="button" className={styles.mushroom}
      disabled={mushroom === "dropping"} data-dropping={mushroom === "dropping"} aria-label="Collect the mushroom power-up"
      style={{ left: MUSHROOM_X - 36, top: WORLD.floor - 72 }} onClick={() => {
        guideHost?.focus({ preventScroll: true });
        onMoveTo(MUSHROOM_X, reduced);
      }}/>}
    <button type="button" className={styles.pipe} onClick={enter} aria-label="Enter green pipe arcade" style={{ left: PIPE_X - 72, top: 703 }}>
      <Image unoptimized width={192} height={192} className={styles.shaft} src="/game/arcade/frames/pipe.png" alt=""/>
      <span>↓ Enter</span>
    </button>
    {!suspended && guideHost && (notice || learning) && createPortal(<p role="status" className={styles.guide}>{notice || <>
      <strong>This room is playable!</strong><br/>
      <span className={styles.desktopTip}>Click or use ← → to walk. ↑ to jump.</span>
      <span className={styles.touchTip}>Tap to walk. Tap a block to hit it.</span>
    </>}</p>, guideHost)}
  </>;
}
