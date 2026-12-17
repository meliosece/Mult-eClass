import React from 'react';
import {
  Award,
  Axe,
  BellRing,
  BookOpen,
  BookUser,
  Dices,
  FileText,
  Gem,
  Layers,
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
  Swords,
  Dices,
  Timer,
  BellRing,
  Sparkles,
  ShieldAlert,
  Users,
  Award,
  BookUser,
  Skull,
  Store,
  Gem,
  Axe,
  Shield,
  Wand2,
  FileText,
  Layers,
  BookOpen,
};

export const ToolIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  const Icon = ICON_MAP[name] ?? Sparkles;
  return <Icon className={className} />;
};
