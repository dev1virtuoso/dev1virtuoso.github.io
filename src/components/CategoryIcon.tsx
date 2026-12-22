import {
  Bot,
  BrainCircuit,
  Cpu,
  Gamepad2,
  GitFork,
  PenLine,
  Smartphone,
  Terminal,
  Wrench,
  type LucideProps,
} from 'lucide-react';
import type { CategoryId } from '../data';

const icons: Record<CategoryId, React.ComponentType<LucideProps>> = {
  ai: BrainCircuit,
  robotics: Bot,
  apps: Smartphone,
  hardware: Cpu,
  tools: Wrench,
  games: Gamepad2,
  systems: Terminal,
  writing: PenLine,
  'open-source': GitFork,
};

export function CategoryIcon({
  category,
  ...props
}: { category: CategoryId } & LucideProps) {
  const Icon = icons[category];
  return <Icon {...props} />;
}
