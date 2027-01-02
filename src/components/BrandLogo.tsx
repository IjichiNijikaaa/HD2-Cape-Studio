/** Minimalist geometric cape emblem for HD2 Cape Studio. */
export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0 shadow-xs rounded-[9px]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hd2-bg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="hd2-cape" x1="10" y1="8" x2="26" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="9" fill="url(#hd2-bg)" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="8.25"
        stroke="rgba(255,255,255,0.09)"
        strokeWidth="1.5"
      />
      {/* Draped cape silhouette with V-collar notch and flared hem */}
      <path
        d="M12.8 8.4L18 11.4L23.2 8.4L24.5 13L27.8 26.8C24.9 28.2 21.5 28.9 18 28.9C14.5 28.9 11.1 28.2 8.2 26.8L11.5 13L12.8 8.4Z"
        fill="url(#hd2-cape)"
      />
      {/* Clean negative-space fold slash (lower right drape) */}
      <path
        d="M21.8 18.6L17.4 29.2"
        stroke="#0f172a"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      {/* Minimalist 4-point star glint (upper left chest) */}
      <path
        d="M15.4 14.3L16.15 16.25L18.1 17L16.15 17.75L15.4 19.7L14.65 17.75L12.7 17L14.65 16.25L15.4 14.3Z"
        fill="#0f172a"
        fillOpacity="0.9"
      />
    </svg>
  );
}

/** Minimalist monochrome Bilibili TV icon. */
export function BilibiliIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <rect x="3" y="6.5" width="18" height="13" rx="3.2" />
      <path d="M8.5 3.5L11 6.5" />
      <path d="M15.5 3.5L13 6.5" />
      <line x1="9" y1="12" x2="9" y2="14.5" />
      <line x1="15" y1="12" x2="15" y2="14.5" />
    </svg>
  );
}

/** Minimalist monochrome Heybox (小黑盒) cube-H icon. */
export function HeyboxIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M8.5 8V16" />
      <path d="M15.5 8V16" />
      <path d="M8.5 12H15.5" />
    </svg>
  );
}

/** Minimalist monochrome GitHub mark icon. */
export function GitHubIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}
