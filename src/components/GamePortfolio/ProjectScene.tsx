import styles from "./ProjectShowcase.module.css";

// A small fixed pixel grid keeps the silhouettes sharp at any card width.
// Seed the lights by position so a scene stays the same when revisited.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const noise = (i: number) =>
  ((Math.imul(i + 13, 2654435761) ^ Math.imul(i * i + 3, 1597334677)) >>> 0) /
  4294967296;

function Skyline() {
  return (
    <g>
      {range(24).map((i) => {
        const y = 63 + Math.floor(noise(i) * 32);
        return (
          <g key={i} transform={`translate(${i * 14} ${y})`}>
            <path fill="#393949" d="M0 45V0h3v-3h8v3h4v45Z" />
            {range(15).map(
              (j) =>
                noise(i * 87 + j) > 0.45 && (
                  <rect
                    key={j}
                    x={2 + (j % 3) * 4}
                    y={3 + Math.floor(j / 3) * 5}
                    width="2"
                    height="2"
                    fill={j % 4 ? "#666272" : "#f6c786"}
                  />
                ),
            )}
          </g>
        );
      })}
    </g>
  );
}

function Campus() {
  return (
    <>
      <Skyline />
      <g fill="#20202c">
        <path d="M60 120V79h117v-9h71v9h72v41Z" />
        <path d="M198 70V39h-3v-4h5v-4h3v-4h4v-5h3V12h2v10h3v5h4v4h3v4h5v4h-3v31Z" />
        <path d="M195 40h32v2h-32zM193 62h36v4h-36z" fill="#595261" />
        <circle cx="211" cy="52" r="8" fill="#ffda93" />
        <path d="M210 51h6v2h-6Z" />
        <path className={styles.hand} d="M210 46h2v7h-2Z" />
        <path d="M174 79h74v-5h-8v-4h-9v-4h-11v-4h-18v4h-11v4h-9v4h-8Z" />
        {range(16).map((i) => (
          <g key={i} transform={`translate(${78 + i * 16} 82)`}>
            <path fill="#494350" d="M0 0h2v31H0zM2 0h14v2H2z" />
            <path
              fill={i % 3 ? "#e2ac75" : "#776066"}
              d="M6 6h6v8H6zM6 19h6v9H6z"
            />
            <path d="M8 6h1v22H8z" />
          </g>
        ))}
      </g>
      <path
        fill="#101019"
        d="M0 147v-31h320v31zM183 114v-3h55v3zM194 109V84h35v25z"
      />
      {range(6).map((i) => (
        <g key={i} transform={`translate(${110 + i * 36} 121)`}>
          <path fill="#101019" d="M0 0v-23h2V0zM-3-24v-5h8v5Z" />
          <path fill="#ffd88b" d="M-1-27h4v4h-4z" />
        </g>
      ))}
    </>
  );
}

function Bali() {
  return (
    <>
      <path
        fill="#595162"
        d="M0 80L64 59l26 6 22-13 12 2 44-21 8 1 18 15 6 1 23 16 58-16 39 16v37H0Z"
      />
      <path
        fill="#3b394b"
        d="M0 85l74-26 37 20 24-3 31-17 18 6 13-3 28 12 34-8 61 18v13H0Z"
      />
      <path fill="#957676" d="M0 91h320v48H0z" />
      <g className={styles.water}>
        {range(115).map((i) => (
          <rect
            key={i}
            x={Math.floor(noise(i) * 320)}
            y={92 + ((i * 7) % 31)}
            width={3 + (i % 21)}
            height={1}
            fill={i % 3 ? "#625967" : "#e9af7f"}
          />
        ))}
      </g>
      <g fill="#20202a">
        <path d="M80 99v-3h48v-4h61v-3h45v4h18v5h-44v2Z" />
        {[0, 1, 2].map((i) => (
          <g
            key={i}
            transform={`translate(${[206, 173, 232][i]} 95) scale(${[1, 0.65, 0.48][i]})`}
          >
            <path d="M-10 0v-17h6v-37h3v-12h2v12h3v37h6V0Z" />
            {range(5).map((j) => (
              <path
                key={j}
                transform={`translate(0 ${-16 - j * 9}) scale(${1 - j * 0.13} 1)`}
                d="M-18 0v-2h5v-2h4v-2h4v-3H5v3h4v2h4v2h5v2Z"
              />
            ))}
            <path fill="#ffd081" d="M-6-12h4v8h-4zM2-12h4v8H2z" />
          </g>
        ))}
      </g>
      <g fill="#151521">
        <path d="M297 137l-8-50-14-37 3-1 18 36 12 48Z" />
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(276 52) scale(${side} 1)`}>
            {[-45, 0, 49].map((a) => (
              <path
                key={a}
                transform={`rotate(${a})`}
                d="M0 0l12-9 12-2 13 5 7 9-11-5 2 5-9-8 1 5-9-6v4l-7-2L1 4Z"
              />
            ))}
          </g>
        ))}
      </g>
    </>
  );
}

function Reading() {
  return (
    <>
      <Skyline />
      <path
        fill="#1a1923"
        d="M80 0h5v113h-5zM165 0h4v112h-4zM255 0h6v112h-6zM0 61h320v4H0zM0 98h320v49H0z"
      />
      <path fill="#754e40" d="M0 103h320v34H0z" />
      <path
        fill="#17151c"
        d="M265 111v-4h9V65l-23-27-13 12-4-5 18-17 29 35v44h9v4zM216 48l10-9h12l10 9v10h-32Z"
      />
      <path fill="#ffdc93" d="M217 55h30v4h-30zM227 59h10v3h-10z" />
      <path fill="#ffbd62" opacity=".17" d="M218 58h29l22 56h-93Z" />
      <path
        fill="#352735"
        d="M126 120l12-23h40l14 6 15-6h41l12 23h-62v3h-12v-3z"
      />
      <path fill="#f0bf80" d="M130 117l11-24h32l17 7v19l-20-4z" />
      <path fill="#ffe1a2" d="M193 119v-19l17-7h32l12 23h-43Z" />
      {range(5).map((i) => (
        <path
          key={i}
          transform={`translate(0 ${i * 3})`}
          fill="#b4825f"
          d="M146 97h24v1h-24zM211 97h25v1h-25z"
        />
      ))}
      <path fill="#29212a" d="M99 88h24v23H99zM93 91h7v4h-4v6h4v3h-7z" />
      <path
        className={styles.steam}
        fill="#ffe1a2"
        opacity="0"
        d="M105 85v-5h3v-4h2v5h-3v4zM114 82v-6h2v6z"
      />
      <path fill="#eaa56e" d="M99 87h24v2H99zM121 89h2v19h-2z" />
    </>
  );
}

function Cutout() {
  return (
    <>
      <path
        className={styles.wipe}
        fill="url(#cut-grid)"
        d="M203 0h117v145H203z"
      />
      <path fill="#494353" d="M0 121l65-49 26 9 45-35 42 29 25-10v59Z" />
      <path fill="#242331" d="M0 125l76-30 32 7 75-33 20 22v32Z" />
      <g transform="translate(204 78) rotate(-14)">
        <path fill="#201f2a" d="M-53-44h24l14 23 19 17 46 12 7 9v13H-64V-7z" />
        <path fill="#eea964" d="M-52-39h19l15 26 25 14 40 10 5 9H-60V-5Z" />
        <path fill="#fde4b7" d="M-61 18H53v8H-61zM-42-13l12 3 24 19h-12Z" />
        {range(4).map((i) => (
          <path
            key={i}
            transform={`translate(${i * 6} ${i * 6})`}
            fill="#fff1d7"
            d="M-29-21h11v3h-11Z"
          />
        ))}
      </g>
      <path
        stroke="#fff"
        fill="none"
        strokeDasharray="3 3"
        d="M125 24h154v94H125z"
      />
      <path
        fill="white"
        stroke="#222"
        strokeWidth="2"
        d="M270 105v25l6-6 5 10 5-3-6-10h9z"
      />
    </>
  );
}

export function ProjectScene({ slug }: { slug: string }) {
  return (
    <svg
      className={styles.scene}
      viewBox="0 0 320 146"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="project-sky" x2="0" y2="1">
          <stop className={styles.zenith} stopColor="#17192d" />
          <stop className={styles.dusk} offset=".36" stopColor="#695971" />
          <stop offset=".62" stopColor="#f3ac73" />
          <stop offset="1" stopColor="#342939" />
        </linearGradient>
        <pattern
          id="cut-grid"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#474354" d="M0 0h20v20H0z" />
          <path fill="#605b6d" d="M0 0h10v10H0zM10 10h10v10H10z" />
        </pattern>
      </defs>
      <path fill="url(#project-sky)" d="M0 0h320v146H0z" />
      {range(55).map((i) => (
        <rect
          key={i}
          x={Math.floor(noise(i) * 319)}
          y={i % 44}
          width="1"
          height="1"
          fill="#fff"
          opacity={(0.3 + noise(i + 3) * 0.7).toFixed(2)}
        />
      ))}
      <circle
        className={styles.sun}
        cx={slug === "avana" ? 135 : 124}
        cy="38"
        r="13"
        fill="#ffde9c"
      />
      {slug === "avana" ? (
        <Bali />
      ) : slug === "spyll" ? (
        <Campus />
      ) : slug === "dailicle" ? (
        <Reading />
      ) : (
        <Cutout />
      )}
      {slug !== "autoremov" && (
        <path
          fill="#101018"
          d="M0 146V95l45 18 39-4 31 23 53 4 52-4 44-6 28-16 28-5v41Z"
        />
      )}
    </svg>
  );
}
