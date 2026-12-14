import { LoginScreen } from "./LoginScreen";
import { googleSignInEnabled } from "@/lib/auth";

export default function LoginPage() {
  return <LoginScreen googleEnabled={googleSignInEnabled} />;
}
