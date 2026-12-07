import { Globe } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { church, socials as defaultSocials, type SocialLink, type SocialPlatform } from "@/lib/church";
import { SocialIcon } from "./social-icons";

/** Brand colours on a white disc, the same in light and dark mode so each mark stays recognisable. */
const PLATFORMS: Record<SocialPlatform, { label: string; color: string }> = {
  instagram: { label: "Instagram", color: "#E4405F" },
  youtube: { label: "YouTube", color: "#FF0000" },
  facebook: { label: "Facebook", color: "#1877F2" },
  tiktok: { label: "TikTok", color: "#111111" },
  whatsapp: { label: "WhatsApp", color: "#128C7E" },
  x: { label: "X", color: "#111111" },
};

/** The church website and social pages in one card. Shows just the website button when no socials are configured. */
export function FindUsOnline({ links = defaultSocials }: { links?: readonly SocialLink[] }) {
  const safe = links.filter((link) => link.url.startsWith("https://"));

  return (
    <section
      id="socials"
      aria-labelledby="find-us-title"
      className="scroll-mt-4 rounded-[var(--radius-card)] border border-border bg-surface p-5 text-center shadow-sm sm:p-6"
    >
      <h2 id="find-us-title" className="type-card flex items-center justify-center gap-2">
        <Globe aria-hidden className="size-4 text-primary" />
        Follow us online
      </h2>
      <p className="mt-1 text-balance text-sm text-fg-muted">
        {safe.length > 0 ? "Stay close to the church family between Sundays." : "Read more about us on our website."}
      </p>

      {safe.length > 0 && (
        <ul className="mt-4 flex flex-wrap justify-center gap-3">
          {safe.map((link) => {
            const { label, color } = PLATFORMS[link.platform];
            return (
              <li key={link.platform}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label}${link.handle ? ` ${link.handle}` : ""} (opens in a new tab)`}
                  className="flex size-12 items-center justify-center rounded-full border border-border bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  style={{ color }}
                >
                  <SocialIcon platform={link.platform} className="size-6" />
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <a href={church.websiteUrl} className={buttonClasses("secondary", false, "mt-4")}>
        Visit church website
      </a>
    </section>
  );
}
