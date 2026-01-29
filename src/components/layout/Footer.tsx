'use client';

export function Footer() {
  return (
    <footer className="bg-uofa-green text-white mt-auto">
      <div className="container mx-auto px-3 py-2 max-w-[1600px]">
        <div className="flex flex-col md:flex-row justify-between items-center gap-2 text-xs">
          <p className="text-white/70">
            Planning purposes only. Consult your Co-op advisor before making changes.
          </p>
          <p className="text-uofa-gold">
            © {new Date().getFullYear()} Faculty of Engineering
          </p>
        </div>
      </div>
    </footer>
  );
}
