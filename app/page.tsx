export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-semibold">BrewFlow</h1>
      <ul className="text-lg space-y-1">
        <li>
          <a className="underline" href="/order">/order — customer</a>
        </li>
        <li>
          <a className="underline" href="/barista">/barista — ticket queue</a>
        </li>
        <li>
          <a className="underline" href="/dashboard">/dashboard — analytics</a>
        </li>
      </ul>
    </main>
  );
}
