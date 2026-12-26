// The 2027 brand marks, the same files as the website: the engraved ring and the lowercase wordmark.

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className={`wd-logo${small ? ' small' : ''}`}>
      <img className="ring" src="/brand/ring-small.webp" alt="" width={42} height={42} />
      <img
        className="word"
        src="/brand/wordmark.svg"
        alt="Wired Different"
        width={150}
        height={24}
      />
    </span>
  );
}

/** Josh in the big ring. The ring turns, slowly; he doesn't. */
export function JoshRing() {
  return (
    <div className="wd-ring" aria-hidden="true">
      <span>
        <img src="/brand/josh.webp" alt="" width={1536} height={1024} />
      </span>
      <img src="/brand/ring.webp" alt="" width={1024} height={1024} />
    </div>
  );
}
