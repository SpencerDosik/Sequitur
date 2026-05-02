import { Wordmark } from "@/components/Home/Wordmark";
import { DualCaseInput } from "@/components/Home/DualCaseInput";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-bone flex flex-col items-center justify-center px-6 py-24">
      <div className="w-full max-w-2xl flex flex-col items-center gap-16">
        <Wordmark />
        <DualCaseInput />
      </div>
    </main>
  );
}
