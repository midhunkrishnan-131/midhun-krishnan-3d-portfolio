"use client";

import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/layout/Container";
import { SceneSlot } from "@/components/three/core/SceneSlot";
import { ScrollTrigger } from "@/lib/animations/gsap";
import { cn } from "@/lib/utils/cn";

const STEPS = [
  {
    title: "Connect the data",
    text: "Business tools, APIs, databases and documents feed the system.",
  },
  {
    title: "Build the AI",
    text: "Assistants and applications on top of large language model APIs.",
  },
  {
    title: "Automate the work",
    text: "AI agents and scripts take over repetitive tasks.",
  },
  { title: "Deploy it", text: "The system goes live for real use." },
  {
    title: "Keep watch",
    text: "Monitoring it and fixing problems when they appear.",
  },
  {
    title: "Lead the team",
    text: "As Team Lead of my department, I lead the people behind it.",
  },
];

const POINTS = [
  [200, 60],
  [321, 130],
  [321, 270],
  [200, 340],
  [79, 270],
  [79, 130],
];

/** Flat-mode version of the assembly: stations and wires light up per step. */
function JourneyArt({ step }: { step: number }) {
  return (
    <svg
      viewBox="0 0 400 400"
      className="h-full w-full text-paper-faint"
      aria-hidden="true"
      focusable="false"
    >
      {POINTS.map(([x, y], i) => (
        <g
          key={i}
          className="transition-opacity duration-500"
          opacity={i <= step ? 1 : 0.12}
        >
          <path d={`M200 200 L${x} ${y}`} stroke="currentColor" />
          <circle cx={x} cy={y} r="20" fill="#d8d4cc" />
          <text
            x={x}
            y={y + 5}
            textAnchor="middle"
            fontSize="14"
            fontFamily="monospace"
            fill="#161616"
          >
            {i + 1}
          </text>
        </g>
      ))}
      <circle
        cx="200"
        cy="200"
        r={26 + step * 4}
        fill="var(--color-ember)"
        className="transition-all duration-500"
      />
    </svg>
  );
}

/**
 * A pinned scroll story under the Reachus chapter: the stage holds still while
 * scrolling builds the system one step at a time.
 */
export function ReachusJourney() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = (self: ScrollTrigger) =>
      setStep(Math.min(STEPS.length - 1, Math.floor(self.progress * 6)));
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: read,
      onRefresh: read,
    });
    return () => trigger.kill();
  }, []);

  return (
    <div ref={ref} id="reachus-journey" className="relative h-[340svh]">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden pt-20 pb-16">
        <Container size="wide">
          <div className="grid items-center gap-4 lg:grid-cols-12 lg:gap-8">
            <SceneSlot
              scene="reachus"
              scrollTargetId="reachus-journey"
              progressMode="pin"
              fallback={<JourneyArt step={step} />}
              className="h-[38svh] w-full lg:order-2 lg:col-span-7 lg:h-[72svh]"
            />
            <div className="flex flex-col gap-4 lg:col-span-5">
              <p className="font-mono text-micro text-ember uppercase">
                Scroll to build the system
              </p>
              <ol className="flex flex-col">
                {STEPS.map((item, i) => (
                  <li
                    key={item.title}
                    aria-current={i === step ? "step" : undefined}
                    className={cn(
                      "border-l-2 py-1.5 pl-4 transition-colors duration-500 lg:py-3",
                      i <= step ? "border-ember" : "border-line",
                    )}
                  >
                    <h3
                      className={cn(
                        "font-display text-xl transition-colors duration-500 lg:text-3xl",
                        i === step ? "text-paper" : "text-paper-faint",
                      )}
                    >
                      {item.title}
                    </h3>
                    <p
                      className={cn(
                        "text-sm text-paper-dim",
                        i !== step && "sr-only",
                      )}
                    >
                      {item.text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
}
