import {
  Building2,
  FileSignature,
  FolderOpen,
  Globe2,
  Handshake,
  LayoutTemplate,
  type LucideIcon,
  Package,
  Palette,
  PhoneCall,
  PhoneIncoming,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

/**
 * Icônes référencées par nom dans src/lib/brief (étapes, objectifs).
 * Import explicite de chaque icône : seules celles-ci entrent dans le bundle.
 */
const ICONS: Record<string, LucideIcon> = {
  Building2,
  FileSignature,
  FolderOpen,
  Globe2,
  Handshake,
  LayoutTemplate,
  Package,
  Palette,
  PhoneCall,
  PhoneIncoming,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
  Wrench,
};

export function iconByName(name: string): LucideIcon {
  return ICONS[name] ?? Sparkles;
}
