import "./globals.css";
import NavBar from "@/presentation/components/NavBar";
import Footer from "@/presentation/components/Footer";
import Providers from "./Provider";
import { AlertProvider } from "@/presentation/components/AlertProvider";
import AccessProvider from "@/domain/providers/accesProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">

      <body
        className={`className="bg-gray-50`}
      >
        <AlertProvider>
        <Providers>
          <AccessProvider>
        <NavBar/>
        <div style={{width:'100%'}} className="mt-17">
        {children}
        </div>
        <Footer />
          </AccessProvider>
        </Providers>
        </AlertProvider>
      </body>
    </html>
  );
}
