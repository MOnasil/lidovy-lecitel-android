import { createFileRoute, redirect } from "@tanstack/react-router";

// "Moje zahrádka" is hidden for now: the component (src/components/ll/Zahradka.tsx) and the
// stored garden data stay, the page redirects to Moje léky. To bring it back, restore
// `component: Zahradka` here and the menu item in Layout.tsx.
export const Route = createFileRoute("/zahradka")({
  beforeLoad: () => {
    throw redirect({ to: "/interakce", replace: true });
  },
});
