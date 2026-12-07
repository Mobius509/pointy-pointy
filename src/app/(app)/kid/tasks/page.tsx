import { redirect } from "next/navigation";
import { PageHeader } from "@/ui";
import { kidContext } from "../kid-context";
import { KidNav } from "../KidNav";
import { TasksScreen } from "../screens/Tasks";

export const metadata = { title: "Today's tasks — Pointy Points" };

export default async function KidTasks() {
  const { detail, kid } = await kidContext();
  if (!kid) redirect("/kid");
  return (
    <>
      <KidNav arcade={detail.plan.features.games} kidName={kid.name} />
      <main className="mx-auto max-w-ds-content px-6 pb-16">
        <PageHeader title="Today's tasks" />
        <TasksScreen detail={detail} kid={kid} />
      </main>
    </>
  );
}
