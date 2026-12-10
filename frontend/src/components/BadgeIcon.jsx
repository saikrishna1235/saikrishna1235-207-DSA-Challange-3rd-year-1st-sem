import React from 'react';
import {
  Zap,
  Flame,
  Award,
  Crown,
  Target,
  Shield,
  Trophy,
  Swords,
  BookOpen,
  Layers,
  Timer,
  Repeat
} from 'lucide-react';

const ICON_MAP = {
  zap: Zap,
  flame: Flame,
  award: Award,
  crown: Crown,
  target: Target,
  shield: Shield,
  trophy: Trophy,
  sword: Swords,
  book: BookOpen,
  layers: Layers,
  timer: Timer,
  repeat: Repeat
};

export default function BadgeIcon({ name, size = 18, className = '' }) {
  const Icon = ICON_MAP[name] || Award;
  return <Icon size={size} className={className} />;
}
