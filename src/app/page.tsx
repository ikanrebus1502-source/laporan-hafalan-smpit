import { redirect } from "next/navigation";

/**
 * Selalu arahkan root URL ke halaman /login agar menyalin link utama
 * di tab baru tidak langsung membuka dashboard tanpa verifikasi tab.
 */
export default function HomePage() {
  redirect("/login");
}
