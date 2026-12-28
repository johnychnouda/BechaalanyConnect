import React from "react";
import PageLayout from "@/components/ui/page-layout";

interface AuthCardProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}

/** The centred card of the password and email-link pages, the same as sign-in in both themes. */
export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <PageLayout>
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background-dark py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-app-red mb-1 tracking-tight">{title}</h1>
            {subtitle && <div className="text-app-black dark:text-white text-sm sm:text-base">{subtitle}</div>}
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 sm:p-8">{children}</div>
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
