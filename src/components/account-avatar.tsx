import { avatarHue, initials } from "@/lib/format";

/** Local monogram avatar. No profile images are fetched from Instagram. */
export function AccountAvatar({
  username,
  size = "md",
}: {
  username: string;
  size?: "sm" | "md" | "lg";
}) {
  const hue = avatarHue(username);
  const dimensions = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dimensions}`}
      style={{
        backgroundColor: `hsl(${hue} 48% 90%)`,
        color: `hsl(${hue} 42% 28%)`,
      }}
    >
      {initials(username)}
    </span>
  );
}
