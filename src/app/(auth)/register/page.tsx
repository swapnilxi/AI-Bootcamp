import { RegisterScreen } from "./RegisterScreen";
import { googleSignInEnabled } from "@/lib/auth";

export default function RegisterPage() {
  return <RegisterScreen googleEnabled={googleSignInEnabled} />;
}
