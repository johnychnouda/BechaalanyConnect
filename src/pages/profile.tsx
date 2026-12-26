import { GetServerSideProps } from "next";

/**
 * Used to render the literal string "Profile" — a 5-line stub, while still
 * listed as a protected route in middleware.ts. The real profile/account
 * editing page is account-settings; redirect here (server-side, so there's
 * no client-rendered flash of the stub) rather than leaving a dead end.
 */
export const getServerSideProps: GetServerSideProps = async ({ locale, defaultLocale }) => {
  // Next does not add the locale to a redirect returned from getServerSideProps, so
  // /ar/profile used to land on the English page.
  const prefix = locale && locale !== defaultLocale ? `/${locale}` : "";

  return {
    redirect: {
      destination: `${prefix}/account-dashboard/account-settings`,
      permanent: false,
    },
  };
};

export default function Profile() {
  return null;
}
