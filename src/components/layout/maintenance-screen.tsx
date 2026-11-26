import Image from "next/image";
import { Mail, Phone, Wrench } from "lucide-react";
import { getSettings } from "@/lib/content";

/**
 * Full-page maintenance screen (server component). Rendered by the public
 * layout when Site Settings -> maintenance mode is enabled.
 */
export async function MaintenanceScreen() {
  const s = await getSettings();
  return (
    <div className="mesh-gradient-hero flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <Image
        src={s.logo || "/images/brand/logo.png"}
        alt={s.name}
        width={235}
        height={88}
        style={{ width: "auto" }}
        className="mx-auto mb-10 h-14 w-auto brightness-0 invert"
        priority
      />
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
        <Wrench className="h-8 w-8 text-danphe-accent-light" aria-hidden />
      </div>
      <h1 className="font-heading mb-4 text-3xl font-bold text-white sm:text-4xl">
        We&rsquo;ll be back shortly
      </h1>
      <p className="mb-8 max-w-md text-white/70">
        {s.name} is undergoing scheduled maintenance to bring you an even better experience. Please
        check back in a little while.
      </p>
      <div className="flex flex-col gap-3 text-sm text-white/80 sm:flex-row">
        {s.email ? (
          <a
            href={`mailto:${s.email}`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            <Mail className="h-4 w-4" aria-hidden /> {s.email}
          </a>
        ) : null}
        {s.phoneDisplay ? (
          <a
            href={`tel:${s.phone}`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            <Phone className="h-4 w-4" aria-hidden /> {s.phoneDisplay}
          </a>
        ) : null}
      </div>
    </div>
  );
}
