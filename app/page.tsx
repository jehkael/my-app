export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white text-black">
      <h1 className="text-4xl font-bold">
        Speak Korean in 60 seconds
      </h1>

      <p className="mt-4 text-lg text-gray-600">
        Try your first Korean sentence now.
      </p>

      <a
        href="/try"
        className="mt-6 rounded-xl bg-black px-6 py-3 text-white"
      >
        Start Speaking
      </a>
    </main>
  );
}