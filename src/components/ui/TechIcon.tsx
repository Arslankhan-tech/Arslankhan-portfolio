import {
  SiBlender,
  SiDart,
  SiGodotengine,
  SiJavascript,
  SiPython,
  SiRust,
  SiTypescript,
  SiUnity,
} from 'react-icons/si';
import type { IconType } from 'react-icons';
import type { TechIconKey } from '../../data/types';

export const TECH_ICONS: Record<TechIconKey, IconType> = {
  javascript: SiJavascript,
  typescript: SiTypescript,
  python: SiPython,
  dart: SiDart,
  rust: SiRust,
  unity: SiUnity,
  godot: SiGodotengine,
  blender: SiBlender,
};

interface TechIconProps {
  name: TechIconKey;
  className?: string;
  title?: string;
}

export function TechIcon({ name, className, title }: TechIconProps) {
  const Icon = TECH_ICONS[name];
  return <Icon className={className} aria-hidden={title ? undefined : true} title={title} focusable="false" />;
}
