import {
  Camera,
  MessageCircle,
  Music2,
  Play,
  Send,
  Shapes,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Category = {
  name: string;
  slug: string;
  description: string;
  icon: LucideIcon;
};

export const categories: Category[] = [
  {
    name: "Instagram",
    slug: "instagram",
    description: "Instagram accounts and creator assets",
    icon: Camera,
  },
  {
    name: "TikTok",
    slug: "tiktok",
    description: "TikTok accounts and creator assets",
    icon: Music2,
  },
  {
    name: "Facebook",
    slug: "facebook",
    description: "Facebook pages and related assets",
    icon: Users,
  },
  {
    name: "YouTube",
    slug: "youtube",
    description: "YouTube channels and creator assets",
    icon: Play,
  },
  {
    name: "Telegram",
    slug: "telegram",
    description: "Telegram channels and groups",
    icon: Send,
  },
  {
    name: "X / Twitter",
    slug: "x-twitter",
    description: "X accounts and related digital assets",
    icon: MessageCircle,
  },
  {
    name: "Snapchat",
    slug: "snapchat",
    description: "Snapchat accounts and creator assets",
    icon: Shapes,
  },
  {
    name: "Other digital products",
    slug: "other",
    description: "Other permitted digital products",
    icon: Shapes,
  },
];
