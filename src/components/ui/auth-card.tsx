import React from "react";
import PageLayout from "@/components/ui/page-layout";
import PageTitle from "@/components/ui/page-title";

interface AuthCardProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}

/** The card of every sign-in, sign-up and password page. It starts at the top, so on a phone the
    first field is on the first screen and stays there when the keyboard opens. */
export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <PageLayout>
      <div className="min-h-[calc(100dvh-11rem)] bg-neutral-50 px-4 py-6 dark:bg-background-dark sm:py-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 sm:gap-6">
          <div className="text-center">
            <PageTitle>{title}</PageTitle>
            {subtitle && <div className="mt-1 text-gray-700 dark:text-gray-200">{subtitle}</div>}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-white/5 sm:p-8">{children}</div>
        </div>
      </div>
    </PageLayout>
  );
}

/** One message above a form: an error is announced at once, anything else politely. */
export function FormMessage({ tone, children }: { tone: "error" | "success" | "info"; children: React.ReactNode }) {
  const colour = {
    error: "text-red-600 dark:text-red-400",
    success: "text-green-700 dark:text-green-400",
    info: "text-app-black dark:text-white",
  }[tone];

  return (
    <div role={tone === "error" ? "alert" : "status"} className={`w-full mb-4 text-center text-sm font-semibold ${colour}`}>
      {children}
    </div>
  );
}
