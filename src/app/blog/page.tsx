import { pageMetadata } from "@/lib/seo";
import { BlogIndex } from "@/components/Journal/JournalFrame";
export const metadata = pageMetadata({ title: "Technical comics about software engineering | Lucky Solanki", description: "Three technical comics about my path into software, building the backend at Blitzit and working with AI.", path: "/blog", card: "notes" });
export default function BlogPage() {
  return <BlogIndex />;
}
