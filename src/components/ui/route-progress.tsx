import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";

/** Fast page changes finish before this, so the bar does not flash on every click. */
const SHOW_AFTER_MS = 150;

/**
 * A thin bar at the top (not red: the bar behind it is) while the next page loads. The current page stays visible and usable,
 * where a full-screen logo used to cover it and lock scrolling on every link.
 */
export default function RouteProgress() {
  const { events, locale } = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = (_url: string, { shallow }: { shallow: boolean }) => {
      // A search or page number written to the address loads nothing.
      if (shallow) return;
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    };
    const stop = () => {
      clearTimeout(timer);
      setVisible(false);
    };

    events.on("routeChangeStart", start);
    events.on("routeChangeComplete", stop);
    events.on("routeChangeError", stop);
    return () => {
      clearTimeout(timer);
      events.off("routeChangeStart", start);
      events.off("routeChangeComplete", stop);
      events.off("routeChangeError", stop);
    };
  }, [events]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1">
      {visible && (
        <>
          <span className="sr-only">{locale === "ar" ? "جارٍ تحميل الصفحة" : "Loading page"}</span>
          <div className="route-progress h-full bg-app-black dark:bg-white" />
        </>
      )}
    </div>
  );
}
