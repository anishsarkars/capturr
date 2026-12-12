import "./tailwind-base.css";
import type { PropsWithChildren } from "react";

export default function Layout(props: PropsWithChildren) {
	return (
		<div className="min-h-dvh w-full bg-[#F1ECEA] text-[#1F2430]">
			{props.children}
		</div>
	);
}
