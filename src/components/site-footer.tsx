import Link from "next/link";
import { LogoMark } from "@/components/icons";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-surface/50">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight">
              <LogoMark className="h-6 w-6" />
              EasyCheck
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
              Know who follows you back. A local-first follower comparison tool
              that keeps your data on your device.
            </p>
          </div>

          <div>
            <p className="eyebrow">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link className="link" href="/check">
                  Start a check
                </Link>
              </li>
              <li>
                <Link className="link" href="/history">
                  Local history
                </Link>
              </li>
              <li>
                <Link className="link" href="/settings">
                  Settings &amp; data
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow">Learn</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link className="link" href="/#how-it-works">
                  How it works
                </Link>
              </li>
              <li>
                <Link className="link" href="/#accuracy">
                  What&apos;s possible
                </Link>
              </li>
              <li>
                <Link className="link" href="/#privacy">
                  Privacy
                </Link>
              </li>
              <li>
                <Link className="link" href="/#faq">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow">Trust</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>No Instagram password</li>
              <li>No follower-list upload</li>
              <li>No auto-unfollow</li>
              <li>Delete your data anytime</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© EasyCheck. Not affiliated with Instagram or Meta.</p>
          <p>
            Built for your own data. Only analyze accounts you own or are authorized to analyze.
          </p>
        </div>
      </div>
    </footer>
  );
}
