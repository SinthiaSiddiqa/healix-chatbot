import { DM_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "./components/navbar/Navbar";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-dm-sans",
});

export const metadata = {
  title: "Healix",
  description: "AI-powered physical and mental health prediction chatbot",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${dmSans.variable} min-h-screen bg-[#090513] font-sans antialiased`}
      >
        <Navbar />

        <div className="flex min-h-screen flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}