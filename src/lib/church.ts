// Static church identity for screens rendered before we have a token (and as a
// fallback when Dove doesn't return the field yet).
export const church = {
  name: "Abiding Word Of Grace Missions",
  formerName: "PKA Amazing Grace Bible Church",
  shortName: "Amazing Grace",
  /** What the community is called in greetings: "Hello Amazing", "Hello Amazing Sarah". */
  greetingName: "Amazing",
  /** Sent to Dove on PIN login to pick the church. */
  slug: "abwog",
  websiteUrl: "https://abwog.org",
} as const;

export const SOCIAL_PLATFORMS = ["instagram", "youtube", "facebook", "tiktok", "whatsapp", "x"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type SocialLink = {
  platform: SocialPlatform;
  url: string;
  /** What to show under the platform name, e.g. "@abwog". Optional. */
  handle?: string;
};

/**
 * The church's social media pages, shown on the home page. Add one entry per platform;
 * the card hides itself while this list is empty. Only https links are shown.
 */
export const socials: readonly SocialLink[] = [
  { platform: "instagram", url: "https://instagram.com/abwoghq", handle: "@abwoghq" },
  // { platform: "youtube", url: "https://youtube.com/@...", handle: "@..." },
  // { platform: "facebook", url: "https://www.facebook.com/share/1Cs8MGjxns/" },
  // { platform: "tiktok", url: "https://tiktok.com/@abwoghq" },
  // { platform: "whatsapp", url: "https://whatsapp.com/channel/..." },
];

/** Switches for optional parts of the UI. */
export const features = {
  /** Show "143 listens" on confessions. Dove always counts them; this only decides whether members see the number. */
  showListenCounts: false,
} as const;

export const MEMBERSHIP_OPTIONS = [
  {
    value: "VISITOR",
    label: "Visitor",
    description: "First-time or occasional guest",
  },
  {
    value: "MEMBER",
    label: "Member",
    description: "Regular part of the congregation",
  },
  {
    value: "WORKER",
    label: "Worker",
    description: "Serves in a church department",
  },
  {
    value: "LEADER",
    label: "Leader",
    description: "Department head, cell leader or elder",
  },
  {
    value: "PASTOR",
    label: "Pastor",
    description: "Ordained minister or pastoral staff",
  },
] as const;

export const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  MEMBERSHIP_OPTIONS.map((o) => [o.value, o.label]),
);
