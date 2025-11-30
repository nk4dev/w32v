import "./global.css";
import Link from "next/link";
import Providers from "./providers";
import NavWalletInfo from "./NavWalletInfo";

export default function Layout({ children }) {
  return (
    <html>
      <head>
        <title>W32 Volts</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body className="pb-16">
        <nav className="sticky top-0 z-50 bg-gray-900 text-white shadow-md">
          <div className="container mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <Link href="/" className="text-xl font-bold hover:text-blue-400">
              W32V
            </Link>
            <div className="flex gap-3 text-sm md:text-base items-center">
              <Link href="/" className="hover:text-blue-400">Home</Link>
              <Link href="/upload" className="hover:text-blue-400">Upload</Link>
              <Link href="/memberships" className="hover:text-blue-400">Memberships</Link>
              <Link href="/creator/membership" className="hover:text-blue-400">Create Tier</Link>
              <Link href="/balance" className="hover:text-blue-400">Balance</Link>
              <Link href="/signup" className="hover:text-blue-400">Wallet</Link>
              <Providers>
                <NavWalletInfo />
              </Providers>
            </div>
          </div>
        </nav>
        <Providers>{children}</Providers>
        <footer className="fixed bottom-0 w-full bg-black text-white py-2 px-4 text-xs md:text-sm">
          <div className="container mx-auto flex flex-wrap justify-between items-center gap-2">
            <div className="flex gap-3">
              <Link href="/about" className="hover:underline">About</Link>
              <Link href="/about" className="hover:underline">Status</Link>
            </div>
            <div>&copy; 2025 VARIUS & NK4DEV</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
