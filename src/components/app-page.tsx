/** Shared frame for the app screens: a soft sky band under the floating navbar. */
export function AppPage({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col">
      <div className="bg-mist px-4 pt-28 pb-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2">
          <p className="eyebrow text-foreground/60">{eyebrow}</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          {description && <div className="max-w-2xl text-foreground/70">{description}</div>}
        </div>
      </div>
      <div className="mx-auto -mt-2 flex w-full max-w-6xl flex-col gap-6 px-4 pb-20">{children}</div>
    </main>
  );
}
