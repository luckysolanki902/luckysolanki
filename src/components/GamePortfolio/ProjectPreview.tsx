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
          <span className={styles.indicator} aria-hidden="true"/>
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
