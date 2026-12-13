"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./ProjectPreview.module.css";

type Props = {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  onOpen?: () => void;
};

export function ProjectPreview(props: Props) {
  // Reset the network state when paging between screenshots.
  return <PreviewFrame key={props.src} {...props}/>;
}

function PreviewFrame({src, alt, className = "", eager, onOpen}: Props) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const loading = status === "loading";

  return (
    <div className={`${styles.frame} ${className}`} aria-busy={loading}>
      {loading && (
        <div className={styles.loader} role="status" aria-label={`Loading ${alt}`}>
          <div className={styles.track} aria-hidden="true">
            <span className={styles.clouds}/>
            <svg className={styles.runner} viewBox="0 0 20 16" fill="currentColor">
              <path className={styles.tail} d="M6 11H2V9H0V4h2v4h2v1h2z"/>
              <path fillRule="evenodd" d="M4 14V8h7V2h1v1h1v1h4V3h1V2h1v5h1v3h-2v1h-3v3h1v2h-4v-3H8v1h1v2H5v-2z M13 6v2h1V6z M17 6v2h1V6z"/>
            </svg>
            <span className={styles.obstacle}/>
          </div>
        </div>
      )}
      {status === "error" ? (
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
