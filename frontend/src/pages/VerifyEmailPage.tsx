import { AuthCard } from "@/components/forms/AuthCard";
import { VerifyCodeForm } from "@/components/forms/VerifyCodeForm";

export function VerifyEmailPage() {
  return (
    <AuthCard>
      <VerifyCodeForm />
    </AuthCard>
  );
}

