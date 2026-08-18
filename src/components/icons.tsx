import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

export function Icon({ size = 20, children, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  );
}

export const HomeIcon = (p: P) => (
  <Icon {...p}><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" /></Icon>
);
export const SearchIcon = (p: P) => (
  <Icon {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></Icon>
);
export const CompassIcon = (p: P) => (
  <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 6-6 2 2-6z" /></Icon>
);
export const RadioIcon = (p: P) => (
  <Icon {...p}><path d="M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" /><path d="m7 8 10-4" /><circle cx="8.5" cy="14" r="1.4" fill="currentColor" stroke="none" /><path d="M12 13h6M12 16h4" /></Icon>
);
export const LibraryIcon = (p: P) => (
  <Icon {...p}><path d="M4 5v14M8 5v14M12 5l8 14" /></Icon>
);
export const PlayIcon = (p: P) => (
  <Icon {...p}><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" /></Icon>
);
export const PauseIcon = (p: P) => (
  <Icon {...p}><path d="M8 6h3v12H8zM13 6h3v12h-3z" fill="currentColor" stroke="none" /></Icon>
);
export const NextIcon = (p: P) => (
  <Icon {...p}>
    <path d="M5 6v12l9-6z" fill="currentColor" stroke="none" />
    <path d="M18 6v12" strokeWidth="2.2" />
  </Icon>
);
export const PrevIcon = (p: P) => (
  <Icon {...p}>
    <path d="M19 6v12L10 12z" fill="currentColor" stroke="none" />
    <path d="M6 6v12" strokeWidth="2.2" />
  </Icon>
);
export const ShuffleIcon = (p: P) => (
  <Icon {...p}><path d="M4 7h4l10 10h3M18 7h3M4 17h4l2.5-2.5" /><path d="m19 5 3 2-3 2M19 15l3 2-3 2" /></Icon>
);
export const RepeatIcon = (p: P) => (
  <Icon {...p}><path d="M17 3h4v4M7 7H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10l4 4v-4h0a2 2 0 0 0 2-2v-2" /><path d="M21 7A14 14 0 0 0 7 7" /></Icon>
);
export const HeartIcon = ({ filled, ...p }: P & { filled?: boolean }) => (
  <Icon {...p}><path d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20z" fill={filled ? "currentColor" : "none"} /></Icon>
);
export const QueueIcon = (p: P) => (
  <Icon {...p}><path d="M4 7h16M4 12h10M4 17h10M16 14l5 3-5 3z" /></Icon>
);
export const VolumeIcon = (p: P) => (
  <Icon {...p}><path d="M4 10v4h3l4 3V7L7 10H4zM16 9.5a4 4 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" /></Icon>
);
export const MuteIcon = (p: P) => (
  <Icon {...p}><path d="M4 10v4h3l4 3V7L7 10H4zM16 10l5 5M21 10l-5 5" /></Icon>
);
export const PlusIcon = (p: P) => (
  <Icon {...p}><path d="M12 5v14M5 12h14" /></Icon>
);
export const MoreIcon = (p: P) => (
  <Icon {...p}><circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none" /></Icon>
);
export const CloseIcon = (p: P) => (
  <Icon {...p}><path d="M6 6l12 12M18 6 6 18" /></Icon>
);
export const ChevronIcon = (p: P) => (
  <Icon {...p}><path d="m7 10 5 5 5-5" /></Icon>
);
export const UploadIcon = (p: P) => (
  <Icon {...p}><path d="M12 16V5M8 8l4-4 4 4M5 19h14" /></Icon>
);
export const TrashIcon = (p: P) => (
  <Icon {...p}><path d="M5 7h14M9 7V5h6v2M8 7l1 13h6l1-13" /></Icon>
);
export const GearIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2.2M12 18.3V20.5M4.9 6.5l1.6 1.6M17.5 15.9l1.6 1.6M3.5 12h2.2M18.3 12H20.5M4.9 17.5l1.6-1.6M17.5 8.1l1.6-1.6" />
  </Icon>
);
