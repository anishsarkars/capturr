import type { Metadata } from "next";
import { CapturStory } from "@/components/captur-story/CapturStory";

export const metadata: Metadata = {
	title: "Captur — Capture in Motion",
	description:
		"Turning raw recordings into trimmed local videos. Screen capture and editing by Captur.",
};

export default function Home() {
	return <CapturStory />;
}
