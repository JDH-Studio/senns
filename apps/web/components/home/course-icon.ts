import { Atom, Briefcase, Calculator, ChartLine, Code2, Cog, Cpu, Database, Dna, FlaskConical, Globe2, HeartPulse, Languages, Leaf, type LucideIcon, Microscope, Pill, Scale, ShieldCheck, Sigma, Sprout, Users, Zap } from "lucide-react";

/** One picture per subject, read from the letters of the course code. Courses not listed show their letters. */
const subjects: [string, LucideIcon][] = [
  ["CSC COS SEN IFT CIT ICT", Code2],
  ["CYB", ShieldCheck],
  ["INS DTS", Database],
  ["MTH MAT", Sigma],
  ["STA", ChartLine],
  ["PHY", Atom],
  ["CHM", FlaskConical],
  ["BIO", Leaf],
  ["BCH", Dna],
  ["MCB", Microscope],
  ["ANA PHS PIO NSC MLS NUR PUH", HeartPulse],
  ["PCL PCH PHA", Pill],
  ["LAW PUL PPL CIL JIL", Scale],
  ["ACC BUS BFN ENT MKT", Briefcase],
  ["ECO", Calculator],
  ["GST", Globe2],
  ["GET MEE CVE CHE", Cog],
  ["EEE ELE", Zap],
  ["CPE", Cpu],
  ["ENG FRE LIN", Languages],
  ["SOC PSY POL", Users],
  ["AGR", Sprout],
];

/** "AUE-ANA 205" is read as ANA: the school's own prefix is not a subject. */
export function courseSubject(code: string) {
  const letters = code.toUpperCase().replace(/^[A-Z]+-/, "").match(/^[A-Z]+/)?.[0] ?? "";
  return { letters: letters.slice(0, 3), Icon: subjects.find(([list]) => list.split(" ").includes(letters))?.[1] };
}
