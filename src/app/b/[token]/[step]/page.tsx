import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BriefShell } from "@/components/brief/BriefShell";
import { StepScreen } from "@/components/brief/StepScreen";
import { STEPS } from "@/lib/brief/steps";

type Params = Promise<{ token: string; step: string }>;

const indexOf = (slug: string) => STEPS.findIndex((s) => s.slug === slug);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const step = STEPS[indexOf((await params).step)];
  return { title: step ? `${step.number}. ${step.title}` : undefined };
}

/** Une étape du questionnaire : /b/{token}/{slug} (slugs de steps.ts). */
export default async function StepPage({ params }: { params: Params }) {
  const index = indexOf((await params).step);
  if (index < 0) notFound();
  return (
    <BriefShell stepIndex={index}>
      <StepScreen stepIndex={index} />
    </BriefShell>
  );
}
