import { TrackForm } from "@/components/TrackForm";
export const metadata = { title: "Lacak pesanan" };
export default function Page() {
  return <section className="wrap page narrow"><h1>Lacak pesanan</h1><p className="lead">Masukkan nomor pesanan dan nomor HP yang kamu pakai saat memesan.</p><TrackForm /></section>;
}
