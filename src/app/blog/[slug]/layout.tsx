// The moving blocks of a post (src/lib/story.ts). The stylesheet is imported here, not in the page, because the tests render the page itself.
import "@/styles/story.css";

export default function PostLayout({ children }: { children: React.ReactNode }) {
  return children;
}
