import React from 'react';
import {
  Archive,
  Award,
  Axe,
  BellRing,
  BookOpen,
  BookUser,
  Boxes,
  Camera,
  Dices,
  FileText,
  Gem,
  Layers,
  QrCode,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Store,
  Swords,
  Timer,
  Users,
  Wand2,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Archive,
  Swords,
  Dices,
  Timer,
  BellRing,
  Sparkles,
  ShieldAlert,
  Users,
  Award,
  BookUser,
  Boxes,
  Camera,
  Skull,
  Store,
  Gem,
  Axe,
  Shield,
  Wand2,
  FileText,
  Layers,
  BookOpen,
  QrCode,
};

export const ToolIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  const Icon = ICON_MAP[name] ?? Sparkles;
  return <Icon className={className} />;
};
