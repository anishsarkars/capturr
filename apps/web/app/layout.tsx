import "@/app/globals.css";
import type { Metadata } from "next";
import type { PropsWithChildren } from "react";

export const metadata: Metadata = {
	title: "Captur — Capture in Motion",
	description:
		"Turning raw recordings into trimmed local videos. Screen capture and editing by Captur.",
};

export default function RootLayout({ children }: PropsWithChildren) {
	return (
		<html
			className="bg-[#F1ECEA] text-[#1F2430]"
			lang="en"
			suppressHydrationWarning
		>
			<head>
				<link
					rel="icon"
					type="image/png"
					sizes="32x32"
					href="/favicon-32x32.png"
				/>
				<link
					rel="icon"
					type="image/png"
					sizes="16x16"
					href="/favicon-16x16.png"
				/>
				<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
				<meta name="theme-color" content="#F1ECEA" />
			</head>
			<body
				className="min-h-dvh bg-[#F1ECEA] text-[#1F2430] antialiased selection:bg-[#DDAD95]/40 selection:text-[#1F2430]"
				suppressHydrationWarning
			>
				<main className="w-full min-h-dvh">{children}</main>
			</body>
		</html>
	);
}
