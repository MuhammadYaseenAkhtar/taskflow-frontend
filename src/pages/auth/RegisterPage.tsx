import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { AuthLayout } from "@/features/auth/components/AuthLayout";

function RegisterPage() {
  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  );
}

export default RegisterPage;
