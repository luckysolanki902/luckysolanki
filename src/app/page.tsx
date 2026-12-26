import { isDatabaseConfigured } from "@/lib/mongodb";
import { publishedTestimonials } from "@/lib/published-testimonials";
import { getApprovedTestimonials } from "@/lib/testimonials";
import { Portfolio } from "@/components/GamePortfolio/Portfolio";
import { Geist, Instrument_Serif, Pixelify_Sans } from "next/font/google";
const pixel = Pixelify_Sans({ subsets: ["latin"], weight: "500", variable: "--font-pixel", display: "swap" });
const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"], variable: "--font-serif", display: "swap" });
const display = Geist({ subsets: ["latin"], variable: "--font-display", display: "swap" });
export const revalidate = 300;
export default async function Home() {
  const testimonials = isDatabaseConfigured() ? await getApprovedTestimonials() : publishedTestimonials;
  return <div className={`${pixel.variable} ${serif.variable} ${display.variable}`}><Portfolio testimonials={testimonials}/></div>;
}
