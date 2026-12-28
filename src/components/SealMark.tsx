/**
 * The shop's mark: the soft wallet with the cream card in the slot and a cream
 * check on the face. It is a shaded render on white, so it sits in the header as
 * a small white tile - app icon style - rather than being cut out, because
 * knocking the white out of a shaded render leaves a halo round the edges.
 *
 * The tab icon is the same wallet and check drawn flat, because at 16px the
 * shading turns to mush: see src/app/favicon.ico and src/app/icon.png.
 */
export function SealMark({ className = "w-9 h-9 rounded-[11px]" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/seal-mark.png"
      alt=""
      width={288}
      height={288}
      className={`bg-white object-contain select-none ${className}`}
      draggable={false}
    />
  );
}
