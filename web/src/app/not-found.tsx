import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 pt-16 text-center">
      <title>Not found · Raat Basera</title>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-mute">पेज नहीं मिला</p>
      <Link href="/" className="btn-ember">Go home</Link>
    </div>
  );
}
