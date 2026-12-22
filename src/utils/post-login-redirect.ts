import { getSession } from "next-auth/react";
import type { NextRouter } from "next/router";

/**
 * Where a customer goes once a session exists. Shared by the sign-in page and the two-factor
 * page so the two cannot drift.
 *
 * startsWith("/") alone let "/\t/evil.example" through: the URL parser strips the TAB, turning
 * it into "//evil.example", and Next hard-navigates off-site. Resolving it and comparing
 * origins catches every such form.
 */
export function safeCallbackTarget(callbackUrl: string | undefined): string {
  if (callbackUrl && callbackUrl.startsWith("/")) {
    try {
      const resolved = new URL(callbackUrl, window.location.origin);
      if (resolved.origin === window.location.origin) {
        return resolved.pathname + resolved.search + resolved.hash;
      }
    } catch {
      // Unparseable: fall back to the homepage
    }
  }
  return "/";
}

export async function goAfterLogin(router: NextRouter): Promise<void> {
  // Users who haven't submitted (or were rejected on) their identity documents must
  // complete verification before using the platform.
  const session = await getSession();
  const verificationStatus = session?.user?.verification_status;
  if (verificationStatus === "unsubmitted" || verificationStatus === "rejected") {
    router.push("/account-verification");
    return;
  }
  router.push(safeCallbackTarget(router.query.callbackUrl as string | undefined));
}
