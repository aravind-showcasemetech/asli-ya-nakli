import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell grid min-h-dvh place-content-center gap-4 text-center">
      <h1 className="text-3xl">This page does not exist</h1>
      <Link href="/" className="btn btn-accent">
        Go to the start
      </Link>
    </main>
  );
}
