import { createFileRoute } from "@tanstack/react-router";
import { StorePage } from "@/components/store/StorePage";

function StoreDemo() {
  return <StorePage demo />;
}

export const Route = createFileRoute("/store-demo")({
  head: () => ({
    meta: [
      { title: "Demo · JP WISLEYS MULTIMEDIA STORE" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: StoreDemo,
});
