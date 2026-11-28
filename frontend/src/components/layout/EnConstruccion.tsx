import { Hammer } from "lucide-react";
import { Card } from "@/components/ui";

export function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <Card>
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Hammer className="size-6" />
        </span>
        <h1 className="text-xl font-bold">{titulo}</h1>
        <p className="max-w-sm text-sm text-slate-500">Esta pantalla se implementa en la siguiente parte.</p>
      </div>
    </Card>
  );
}