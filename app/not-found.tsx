import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-10">
      <h1 className="font-serif text-4xl">That page is not here</h1>
      <p className="mt-2 text-muted">The link may be old. The portfolio is still on the home page.</p>
      <Link href="/" className="mt-4 inline-block text-sm text-teal-deep">
        Back to the portfolio
      </Link>
    </div>
  );
}
