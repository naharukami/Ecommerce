import Link from "next/link";
import { getInitials } from "@/lib/profile";

type UserAvatarProps = {
  name: string;
  href?: string;
};

export function UserAvatar({ name, href }: UserAvatarProps) {
  const initials = getInitials(name);

  const avatar = (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
      title={name}
      aria-label={name}
    >
      {initials}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="transition-opacity hover:opacity-90">
        {avatar}
      </Link>
    );
  }

  return avatar;
}
