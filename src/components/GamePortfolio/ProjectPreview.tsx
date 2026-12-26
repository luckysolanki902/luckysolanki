"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./ProjectPreview.module.css";

type Props = {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  onOpen?: () => void;
};

// On slow connections browsers may start "lazy" images several screens ahead.
// Reserve the space from the start, then fetch the gallery as it approaches.
export function usePreview<T extends HTMLElement>(eager = false) {
  const frame = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element || eager || near) return;
    if (!window.IntersectionObserver) {
      const id = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNear(true);
    }, { rootMargin: "640px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [eager, near]);
  return { frame, show: eager || near };
}

export function ProjectPreview(props: Props) {
  // Reset the network state when paging between screenshots.
  return <PreviewFrame key={props.src} {...props}/>;
}

function PreviewFrame({src, alt, className = "", eager, onOpen}: Props) {
  const { frame, show } = usePreview<HTMLDivElement>(eager);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const loading = status === "loading";

  return (
    <div ref={frame} className={`${styles.frame} ${className}`} aria-busy={show && loading}>
      {show && loading && (
        <div className={styles.loader} role="status" aria-label={`Loading ${alt}`}>
          <span className={styles.indicator} aria-hidden="true"/>
        </div>
      )}
      {!show ? (
        <noscript><Image src={src} alt={alt} fill unoptimized/></noscript>
      ) : status === "error" ? (
        <button type="button" className={styles.retry} onClick={() => {
          setAttempt(value => value + 1);
          setStatus("loading");
        }}>Retry preview ↻</button>
      ) : (
        <Image
          src={attempt ? `${src}?retry=${attempt}` : src}
          alt={alt}
          fill
          unoptimized
          loading={eager ? "eager" : "lazy"}
          onLoad={() => setStatus("ready")}
          onError={() => setStatus("error")}
          className={loading ? styles.pending : styles.loaded}
        />
      )}
      {onOpen && status !== "error" && (
        <button type="button" className={styles.open} aria-label={`Enlarge ${alt}`} aria-haspopup="dialog" onClick={onOpen}/>
      )}
    </div>
  );
}
