import { createFileRoute } from "@tanstack/react-router";
import { PipThrust } from "@/components/pip-thrust";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <PipThrust />;
}
