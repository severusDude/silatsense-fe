import { RecoveryPage } from "@/features/auth/pages/recovery-page";
export const metadata = { title: "Konfirmasi Email — SilatSense", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() { return <RecoveryPage mode="confirm" />; }
