import {
  FiArrowUpRight,
  FiBookOpen,
  FiBox,
  FiFileText,
  FiFlag,
  FiGlobe,
  FiGrid,
  FiLayers,
  FiSearch,
  FiServer,
  FiSmartphone,
  FiTarget,
  FiTerminal,
  FiZap,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';

const ICONS: Record<string, IconType> = {
  globe: FiGlobe,
  smartphone: FiSmartphone,
  box: FiBox,
  server: FiServer,
  grid: FiGrid,
  target: FiTarget,
  zap: FiZap,
  terminal: FiTerminal,
  flag: FiFlag,
  search: FiSearch,
  file: FiFileText,
  book: FiBookOpen,
  layers: FiLayers,
};

/** Resolves a Feather icon name from the showcase category data. */
export function ShowcaseIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? FiArrowUpRight;
  return <Icon className={className} aria-hidden="true" focusable="false" />;
}
