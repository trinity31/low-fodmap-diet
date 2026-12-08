export type IconName = 'home' | 'search' | 'fridge' | 'heart' | 'refresh' | 'close' | 'arrow';

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'home' && (
        <>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </>
      )}
      {name === 'search' && (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4.5 4.5" />
        </>
      )}
      {name === 'fridge' && (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M5 10h14M9 6.5v1M9 13.5v2" />
        </>
      )}
      {name === 'heart' && (
        <path d="M12 20.5S4.5 15.8 4.5 10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9c0 5.5-7.5 10.2-7.5 10.2Z" />
      )}
      {name === 'refresh' && (
        <>
          <path d="M21 4v6h-6" />
          <path d="M20.5 15A9 9 0 1 1 18.4 5.6L21 10" />
        </>
      )}
      {name === 'close' && <path d="m6 6 12 12M6 18 18 6" />}
      {name === 'arrow' && <path d="M5 12h14m-7-7 7 7-7 7" />}
    </svg>
  );
}
