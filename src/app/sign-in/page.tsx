import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { evaluateRouteAccess, getServerSession } from "@/lib/auth/session";
import { env, getServerEnv, isLocalTestAuthEnabled } from "@/lib/env";

export default async function SignInPage() {
  const serverEnv = getServerEnv();
  const session = await getServerSession();
  const decision = evaluateRouteAccess(session, serverEnv.AUTH_ALLOWED_EMAIL);

  if (decision.status === "authenticated") {
    redirect("/");
  }

  const appUrl = process.env["NEXT_PUBLIC_APP_URL"] ?? env.NEXT_PUBLIC_APP_URL;
  const localAuthEnabled = isLocalTestAuthEnabled(serverEnv, appUrl);

  return (
    <SignInForm
      backendUrl={serverEnv.AMPLIFY_BACKEND_URL}
      publishableKey={serverEnv.AMPLIFY_BACKEND_PUBLISHABLE_KEY}
      defaultCallbackUrl={`${appUrl.replace(/\/+$/, "")}/`}
      localAuthEnabled={localAuthEnabled}
    />
  );
}
