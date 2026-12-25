import type { NavLink, SectionNavItem } from "@/types/navigation";

/** The fourteen homepage chapters, in page order. Single source for nav, footer and section ids. */
export const sections = [
  {
    id: "hero",
    number: "01",
    label: "Prologue",
    title: "A Story Still Being Written",
  },
  { id: "about", number: "02", label: "Before technology", title: "About me" },
  {
    id: "beginning",
    number: "03",
    label: "The decision",
    title: "The decision",
  },
  {
    id: "struggle",
    number: "04",
    label: "The struggle",
    title: "The struggle",
  },
  {
    id: "icici-prudential",
    number: "05",
    label: "ICICI Prudential",
    title: "IT support at ICICI Prudential",
  },
  {
    id: "reachus",
    number: "06",
    label: "Reachus Business Hub",
    title: "AI System Engineer and Team Lead at Reachus Business Hub",
  },
  {
    id: "blackbox-learning",
    number: "07",
    label: "Midhun's AI Journey",
    title: "Midhun's AI Journey",
  },
  {
    id: "bca",
    number: "08",
    label: "BCA Computer Science",
    title: "BCA Computer Science",
  },
  {
    id: "perception",
    number: "09",
    label: "SEO at Perception",
    title: "SEO internship at Perception",
  },
  {
    id: "myx",
    number: "10",
    label: "MYX AI",
    title: "MYX AI — cyber defense",
  },
  {
    id: "projects",
    number: "11",
    label: "Project universe",
    title: "Interactive project universe",
  },
  { id: "skills", number: "12", label: "Skills", title: "Skills" },
  {
    id: "future",
    number: "13",
    label: "The future",
    title: "The future",
  },
  { id: "contact", number: "14", label: "Contact", title: "Contact" },
] as const satisfies readonly SectionNavItem[];

export const sectionHref = (id: SectionNavItem["id"]): string => `/#${id}`;

/** Header quick links. "Projects" opens the project catalogue. */
export const primaryLinks: readonly NavLink[] = [
  { href: "/projects", label: "Projects" },
  { href: sectionHref("contact"), label: "Contact" },
];

export const getSection = (id: SectionNavItem["id"]): SectionNavItem => {
  const found = sections.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown section id: ${id}`);
  return found;
};
