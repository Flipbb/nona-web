export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-white">
      <h1 className="text-4xl font-bold mb-6">
        Nona
      </h1>

      <p className="text-gray-600 mb-8 text-center max-w-md">
        Your village-curated baby registry.
      </p>

      <input
        placeholder="Search strollers, carriers, sound machines..."
        className="border rounded-xl px-4 py-3 w-80 shadow-sm"
      />

      <div className="mt-16 text-center">
        <h2 className="text-2xl font-semibold mb-2">Village Picks</h2>
        <p className="text-gray-500">
          Coming soon.
        </p>
      </div>
    </main>
  )
}


