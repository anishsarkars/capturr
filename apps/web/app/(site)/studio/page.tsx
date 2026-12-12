import type { Metadata } from "next";
import { MinimalStudio } from "@/components/minimal/MinimalStudio";

export const metadata: Metadata = {
	title: "Captur Studio — Record & Trim",
	description: "Minimal local screen recorder and basic trim studio by Captur.",
};

export default function StudioPage() {
	return <MinimalStudio />;
}
