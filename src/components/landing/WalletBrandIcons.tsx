/**
 * Recognizable Apple Wallet and Google Wallet icon marks for platform selection UI.
 * Note: Used strictly for descriptive compatibility identification — Seal does not
 * imply endorsement or partnership with Apple Inc. or Google LLC.
 */
export function AppleWalletIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded dark wallet body */}
      <rect x="0.5" y="1" width="27" height="22" rx="5.5" fill="#1C1C1E" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      {/* Stacked colored passes */}
      <rect x="3" y="3.5" width="22" height="6" rx="2.2" fill="#2E90FA" />
      <rect x="3" y="6" width="22" height="6" rx="2.2" fill="#FFCC00" />
      <rect x="3" y="8.5" width="22" height="6" rx="2.2" fill="#34C759" />
      <rect x="3" y="11" width="22" height="6" rx="2.2" fill="#FF5A4E" />
      {/* Light sleeve pocket with curved center notch */}
      <path
        d="M3 13.8h7.1c.6 0 1 .4 1.25.95.4.95 1.45 1.6 2.65 1.6s2.25-.65 2.65-1.6c.25-.55.65-.95 1.25-.95H25V18a3.2 3.2 0 0 1-3.2 3.2H6.2A3.2 3.2 0 0 1 3 18v-4.2Z"
        fill="#E5E5EA"
      />
    </svg>
  );
}

export function GoogleWalletIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Top blue card */}
      <rect x="2.5" y="2" width="23" height="10" rx="3.2" fill="#4285F4" />
      {/* Green card */}
      <rect x="2.5" y="5.5" width="23" height="10" rx="3.2" fill="#34A853" />
      {/* Yellow card */}
      <rect x="2.5" y="9" width="23" height="10" rx="3.2" fill="#FBBC04" />
      {/* Front red card sleeve with curved notch */}
      <path
        d="M2.5 12.6h6.8c.55 0 1.05.28 1.38.73a4.1 4.1 0 0 0 6.64 0c.33-.45.83-.73 1.38-.73h6.8v5.8a3.6 3.6 0 0 1-3.6 3.6H6.1a3.6 3.6 0 0 1-3.6-3.6v-5.8Z"
        fill="#EA4335"
      />
    </svg>
  );
}
