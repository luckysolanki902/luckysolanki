"use client";

import { useId, useRef } from "react";
import { ArrowUpRight, MessageSquareQuote, X } from "lucide-react";
import styles from "./Portfolio.module.css";

export function ReviewQuote({ text, name, affiliation }: { text: string; name: string; affiliation: string }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const long = text.length > 245;
  const boundary = text.lastIndexOf(" ", 215);
  const excerpt = long ? `${text.slice(0, boundary > 0 ? boundary : 215).replace(/,$/, "")}…` : text;

  return <figure className={styles.review}>
    <div className={styles.reviewBubble}>
      <blockquote>{excerpt}</blockquote>
      {long && <button type="button" className={styles.reviewToggle} aria-haspopup="dialog" aria-label={`Read full testimonial from ${name}`} onClick={() => dialog.current?.showModal()}>
        Read full testimonial <ArrowUpRight size={14} aria-hidden="true"/>
      </button>}
    </div>
    {long &&
      <dialog ref={dialog} className={styles.reviewDialog} aria-labelledby={titleId} onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className={styles.reviewPanel}>
          <div className={styles.reviewDialogHeader}>
            <div><h3 id={titleId}>{name}</h3><p>{affiliation}</p></div>
            <button type="button" className={styles.reviewClose} aria-label="Close testimonial" autoFocus onClick={() => dialog.current?.close()}>
              <X size={19} aria-hidden="true"/>
            </button>
          </div>
          <blockquote className={styles.dialogBubble}>{text}</blockquote>
        </div>
      </dialog>
    }
    <figcaption className={styles.reviewAuthor}>
      <span className={styles.reviewIcon}><MessageSquareQuote size={19} aria-hidden="true"/></span>
      <span><strong>{name}</strong><small>{affiliation}</small></span>
    </figcaption>
  </figure>;
}
