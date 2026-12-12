"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ViewMode = "capture" | "edit";
type RecState = "idle" | "recording" | "paused";

function formatClock(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return "00:00:00";
	const hrs = Math.floor(seconds / 3600);
	const mins = Math.floor((seconds % 3600) / 60);
	const secs = Math.floor(seconds % 60);
	return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function pickSupportedMime(): string {
	const candidates = [
		"video/mp4;codecs=avc1,mp4a.40.2",
		"video/webm;codecs=vp9,opus",
		"video/webm;codecs=vp8,opus",
		"video/webm",
	];
	for (const type of candidates) {
		if (
			typeof MediaRecorder !== "undefined" &&
			MediaRecorder.isTypeSupported(type)
		) {
			return type;
		}
	}
	return "video/webm";
}

const GAUGE_TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const SCRUBBER_TICKS = Array.from({ length: 41 }, (_, n) => n);

function TickGauge({ label }: { label: string }) {
	return (
		<div className="hidden sm:flex items-center gap-3 px-3 select-none">
			<div className="flex flex-col items-end gap-[3px]">
				{GAUGE_TICKS.map((tick) => {
					const center = tick === 4;
					return (
						<span
							key={`l-${tick}`}
							className={`block h-[1.5px] rounded-full ${
								center ? "w-4 bg-[#FF3B30]" : "w-2 bg-[#48484A]"
							}`}
						/>
					);
				})}
			</div>
			<span className="text-sm font-medium tabular-nums text-white tracking-tight">
				{label}
			</span>
			<div className="flex flex-col items-start gap-[3px]">
				{GAUGE_TICKS.map((tick) => {
					const center = tick === 4;
					return (
						<span
							key={`r-${tick}`}
							className={`block h-[1.5px] rounded-full ${
								center ? "w-4 bg-[#FF3B30]" : "w-2 bg-[#48484A]"
							}`}
						/>
					);
				})}
			</div>
		</div>
	);
}

export function MinimalStudio() {
	const [mode, setMode] = useState<ViewMode>("capture");
	const [recState, setRecState] = useState<RecState>("idle");
	const [micEnabled, setMicEnabled] = useState(true);
	const [camEnabled, setCamEnabled] = useState(false);
	const [elapsed, setElapsed] = useState(0);
	const [error, setError] = useState<string | null>(null);

	const [clipBlob, setClipBlob] = useState<Blob | null>(null);
	const [clipUrl, setClipUrl] = useState<string | null>(null);
	const [clipName, setClipName] = useState("recording");
	const [duration, setDuration] = useState(0);
	const [currentTime, setCurrentTime] = useState(0);
	const [inTime, setInTime] = useState(0);
	const [outTime, setOutTime] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [muted, setMuted] = useState(false);
	const [exportProgress, setExportProgress] = useState<number | null>(null);

	const previewVideoRef = useRef<HTMLVideoElement | null>(null);
	const camPreviewRef = useRef<HTMLVideoElement | null>(null);
	const topCamBubbleRef = useRef<HTMLVideoElement | null>(null);
	const editVideoRef = useRef<HTMLVideoElement | null>(null);
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const timelineRef = useRef<HTMLDivElement | null>(null);

	const recorderRef = useRef<MediaRecorder | null>(null);
	const chunksRef = useRef<Blob[]>([]);
	const streamsRef = useRef<MediaStream[]>([]);
	const canvasLoopRef = useRef<number | null>(null);
	const timerRef = useRef<number | null>(null);
	const accumulatedMsRef = useRef(0);
	const lastStartMsRef = useRef(0);

	const stopAllStreams = useCallback(() => {
		if (canvasLoopRef.current !== null) {
			cancelAnimationFrame(canvasLoopRef.current);
			canvasLoopRef.current = null;
		}
		if (timerRef.current !== null) {
			window.clearInterval(timerRef.current);
			timerRef.current = null;
		}
		for (const stream of streamsRef.current) {
			for (const track of stream.getTracks()) {
				track.stop();
			}
		}
		streamsRef.current = [];
		if (previewVideoRef.current) {
			previewVideoRef.current.srcObject = null;
		}
		if (camPreviewRef.current) {
			camPreviewRef.current.srcObject = null;
		}
		if (topCamBubbleRef.current) {
			topCamBubbleRef.current.srcObject = null;
		}
	}, []);

	useEffect(() => {
		return () => {
			stopAllStreams();
		};
	}, [stopAllStreams]);

	useEffect(() => {
		return () => {
			if (clipUrl) URL.revokeObjectURL(clipUrl);
		};
	}, [clipUrl]);

	useEffect(() => {
		if (mode !== "capture" || recState !== "idle" || !camEnabled) {
			if (recState === "idle" && camPreviewRef.current?.srcObject) {
				const s = camPreviewRef.current.srcObject as MediaStream;
				for (const t of s.getTracks()) t.stop();
				camPreviewRef.current.srcObject = null;
			}
			if (recState === "idle" && topCamBubbleRef.current?.srcObject) {
				topCamBubbleRef.current.srcObject = null;
			}
			return;
		}

		let cancelled = false;
		navigator.mediaDevices
			.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
			.then((camStream) => {
				if (cancelled) {
					for (const t of camStream.getTracks()) t.stop();
					return;
				}
				if (camPreviewRef.current) {
					camPreviewRef.current.srcObject = camStream;
				}
				if (topCamBubbleRef.current) {
					topCamBubbleRef.current.srcObject = camStream;
				}
			})
			.catch(() => {
				if (!cancelled) {
					setCamEnabled(false);
					setError("Camera permission unavailable.");
				}
			});

		return () => {
			cancelled = true;
		};
	}, [camEnabled, mode, recState]);

	const loadClip = useCallback(
		(blob: Blob, name: string) => {
			if (clipUrl) URL.revokeObjectURL(clipUrl);
			const nextUrl = URL.createObjectURL(blob);
			setClipBlob(blob);
			setClipUrl(nextUrl);
			setClipName(name.replace(/\.[^.]+$/, "") || "recording");
			setCurrentTime(0);
			setDuration(0);
			setInTime(0);
			setOutTime(0);
			setPlaying(false);
			setMode("edit");
		},
		[clipUrl],
	);

	const startClock = useCallback(() => {
		lastStartMsRef.current = performance.now();
		if (timerRef.current !== null) window.clearInterval(timerRef.current);
		timerRef.current = window.setInterval(() => {
			const ms =
				accumulatedMsRef.current + (performance.now() - lastStartMsRef.current);
			setElapsed(ms / 1000);
		}, 100);
	}, []);

	const stopRecording = useCallback(() => {
		if (recorderRef.current && recorderRef.current.state !== "inactive") {
			recorderRef.current.stop();
		}
	}, []);

	const startRecording = useCallback(async () => {
		setError(null);
		if (!navigator.mediaDevices?.getDisplayMedia) {
			setError("Screen capture is not supported in this browser.");
			return;
		}

		try {
			const displayStream = await navigator.mediaDevices.getDisplayMedia({
				video: { frameRate: { ideal: 60, max: 60 } },
				audio: true,
			});
			streamsRef.current.push(displayStream);

			let micStream: MediaStream | null = null;
			if (micEnabled) {
				try {
					micStream = await navigator.mediaDevices.getUserMedia({
						audio: true,
						video: false,
					});
					streamsRef.current.push(micStream);
				} catch {
					// Proceed without mic if denied
				}
			}

			let camStream: MediaStream | null = null;
			if (camEnabled) {
				try {
					camStream = await navigator.mediaDevices.getUserMedia({
						video: { width: 480, height: 360 },
						audio: false,
					});
					streamsRef.current.push(camStream);
					if (camPreviewRef.current) {
						camPreviewRef.current.srcObject = camStream;
					}
					if (topCamBubbleRef.current) {
						topCamBubbleRef.current.srcObject = camStream;
					}
				} catch {
					setCamEnabled(false);
				}
			}

			const audioTracks: MediaStreamTrack[] = [];
			const displayAudio = displayStream.getAudioTracks();
			const micAudio = micStream ? micStream.getAudioTracks() : [];

			if (displayAudio.length > 0 && micAudio.length > 0) {
				const ctx = new AudioContext();
				const dest = ctx.createMediaStreamDestination();
				ctx
					.createMediaStreamSource(new MediaStream(displayAudio))
					.connect(dest);
				ctx.createMediaStreamSource(new MediaStream(micAudio)).connect(dest);
				audioTracks.push(...dest.stream.getAudioTracks());
			} else {
				audioTracks.push(...displayAudio, ...micAudio);
			}

			let outputStream: MediaStream;

			if (camStream) {
				const screenVid = document.createElement("video");
				screenVid.srcObject = displayStream;
				screenVid.muted = true;
				await screenVid.play();

				const camVid = document.createElement("video");
				camVid.srcObject = camStream;
				camVid.muted = true;
				await camVid.play();

				const settings = displayStream.getVideoTracks()[0]?.getSettings();
				const width = settings?.width || 1920;
				const height = settings?.height || 1080;
				const canvas = document.createElement("canvas");
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext("2d");

				const draw = () => {
					if (ctx) {
						ctx.drawImage(screenVid, 0, 0, width, height);
						const pipW = Math.round(width * 0.16);
						const pipH = Math.round((pipW * 3) / 4);
						const pad = Math.round(width * 0.02);
						const x = width - pipW - pad;
						const y = height - pipH - pad;
						ctx.save();
						ctx.beginPath();
						ctx.roundRect(x, y, pipW, pipH, 24);
						ctx.clip();
						ctx.drawImage(camVid, x, y, pipW, pipH);
						ctx.restore();
					}
					canvasLoopRef.current = requestAnimationFrame(draw);
				};
				draw();

				const canvasStream = canvas.captureStream(30);
				outputStream = new MediaStream([
					...canvasStream.getVideoTracks(),
					...audioTracks,
				]);
			} else {
				outputStream = new MediaStream([
					...displayStream.getVideoTracks(),
					...audioTracks,
				]);
			}

			if (previewVideoRef.current) {
				previewVideoRef.current.srcObject = outputStream;
			}

			const mimeType = pickSupportedMime();
			const recorder = new MediaRecorder(outputStream, {
				mimeType,
				videoBitsPerSecond: 6_000_000,
			});
			chunksRef.current = [];

			recorder.ondataavailable = (ev) => {
				if (ev.data.size > 0) chunksRef.current.push(ev.data);
			};

			recorder.onstop = () => {
				const finalMime = recorder.mimeType || mimeType;
				const blob = new Blob(chunksRef.current, { type: finalMime });
				stopAllStreams();
				setRecState("idle");
				accumulatedMsRef.current = 0;
				setElapsed(0);
				if (blob.size > 0) {
					const stamp = new Date()
						.toISOString()
						.replace(/[:.]/g, "-")
						.slice(0, 19);
					loadClip(blob, `captur-${stamp}`);
				}
			};

			displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
				stopRecording();
			});

			recorderRef.current = recorder;
			accumulatedMsRef.current = 0;
			setElapsed(0);
			recorder.start(250);
			setRecState("recording");
			startClock();
		} catch (err) {
			stopAllStreams();
			setRecState("idle");
			if (err instanceof Error && err.name !== "AbortError") {
				setError(err.message);
			}
		}
	}, [
		camEnabled,
		loadClip,
		micEnabled,
		startClock,
		stopAllStreams,
		stopRecording,
	]);

	const togglePause = useCallback(() => {
		const rec = recorderRef.current;
		if (!rec) return;
		if (rec.state === "recording") {
			rec.pause();
			accumulatedMsRef.current += performance.now() - lastStartMsRef.current;
			if (timerRef.current !== null) {
				window.clearInterval(timerRef.current);
				timerRef.current = null;
			}
			setRecState("paused");
		} else if (rec.state === "paused") {
			rec.resume();
			setRecState("recording");
			startClock();
		}
	}, [startClock]);

	useEffect(() => {
		if (mode !== "edit") return;
		let raf = 0;
		const tick = () => {
			const v = editVideoRef.current;
			if (v && !v.paused) {
				if (outTime > inTime && v.currentTime >= outTime) {
					v.pause();
					v.currentTime = inTime;
					setPlaying(false);
					setCurrentTime(inTime);
				} else {
					setCurrentTime(v.currentTime);
				}
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [inTime, mode, outTime]);

	const togglePlayback = useCallback(() => {
		const v = editVideoRef.current;
		if (!v) return;
		if (v.paused) {
			if (v.currentTime < inTime || v.currentTime >= outTime) {
				v.currentTime = inTime;
			}
			v.play()
				.then(() => setPlaying(true))
				.catch(() => {});
		} else {
			v.pause();
			setPlaying(false);
		}
	}, [inTime, outTime]);

	const seekTo = useCallback(
		(time: number) => {
			const v = editVideoRef.current;
			if (!v) return;
			const clamped = Math.max(0, Math.min(duration, time));
			v.currentTime = clamped;
			setCurrentTime(clamped);
		},
		[duration],
	);

	const handleExport = useCallback(async () => {
		if (!clipBlob || !clipUrl) return;
		const trimmed =
			inTime > 0.05 || (duration > 0 && outTime < duration - 0.05);

		if (!trimmed) {
			const ext = clipBlob.type.includes("mp4") ? "mp4" : "webm";
			const a = document.createElement("a");
			a.href = clipUrl;
			a.download = `${clipName}.${ext}`;
			a.click();
			return;
		}

		const video = editVideoRef.current;
		if (!video) return;

		setError(null);
		setExportProgress(0);
		video.pause();
		setPlaying(false);

		try {
			const exportVid = document.createElement("video");
			exportVid.src = clipUrl;
			exportVid.muted = false;
			exportVid.playsInline = true;
			await new Promise<void>((resolve, reject) => {
				exportVid.onloadedmetadata = () => resolve();
				exportVid.onerror = () =>
					reject(new Error("Failed to read video for export."));
			});

			const capture = exportVid as HTMLVideoElement & {
				captureStream?: () => MediaStream;
				mozCaptureStream?: () => MediaStream;
			};
			const stream = capture.captureStream?.() ?? capture.mozCaptureStream?.();

			if (!stream) {
				throw new Error("Browser does not support trimmed stream export.");
			}

			const mimeType = pickSupportedMime();
			const recorder = new MediaRecorder(stream, {
				mimeType,
				videoBitsPerSecond: 6_000_000,
			});
			const chunks: Blob[] = [];
			recorder.ondataavailable = (ev) => {
				if (ev.data.size > 0) chunks.push(ev.data);
			};

			const done = new Promise<Blob>((resolve) => {
				recorder.onstop = () => {
					resolve(new Blob(chunks, { type: recorder.mimeType || mimeType }));
				};
			});

			exportVid.currentTime = inTime;
			await new Promise<void>((resolve) => {
				exportVid.onseeked = () => resolve();
			});

			recorder.start(150);
			await exportVid.play();

			await new Promise<void>((resolve) => {
				const watch = () => {
					const span = Math.max(0.1, outTime - inTime);
					const pct = Math.min(
						100,
						Math.max(0, ((exportVid.currentTime - inTime) / span) * 100),
					);
					setExportProgress(Math.round(pct));
					if (exportVid.currentTime >= outTime || exportVid.ended) {
						exportVid.pause();
						resolve();
						return;
					}
					requestAnimationFrame(watch);
				};
				requestAnimationFrame(watch);
			});

			recorder.stop();
			const outBlob = await done;
			const ext = outBlob.type.includes("mp4") ? "mp4" : "webm";
			const dlUrl = URL.createObjectURL(outBlob);
			const a = document.createElement("a");
			a.href = dlUrl;
			a.download = `${clipName}-trimmed.${ext}`;
			a.click();
			setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Export failed.");
		} finally {
			setExportProgress(null);
		}
	}, [clipBlob, clipName, clipUrl, duration, inTime, outTime]);

	const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setError(null);
		loadClip(file, file.name);
		e.target.value = "";
	};

	const resetToCapture = () => {
		stopAllStreams();
		setRecState("idle");
		setPlaying(false);
		setMode("capture");
	};

	const trimStartPct = duration > 0 ? (inTime / duration) * 100 : 0;
	const trimEndPct = duration > 0 ? (outTime / duration) * 100 : 100;
	const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

	return (
		<div className="min-h-dvh w-full bg-[#F2F2F4] text-[#09090B] flex flex-col items-center py-6 px-4 sm:px-6 gap-5">
			<input
				ref={fileInputRef}
				type="file"
				accept="video/*"
				className="hidden"
				onChange={handleFilePick}
			/>

			{/* Floating Top Dynamic Island Pill */}
			<header className="w-full max-w-[340px] sm:max-w-[380px] h-12 px-4 rounded-full bg-black text-white flex items-center justify-between shadow-[0_12px_30px_rgba(0,0,0,0.14)] shrink-0">
				<div className="flex items-center gap-2.5">
					<span
						className={`inline-block w-3 h-3 rounded-full bg-[#FF3B30] ${
							recState === "recording" ? "animate-pulse" : ""
						}`}
					/>
					<span className="font-medium text-sm tracking-tight tabular-nums text-white">
						{recState === "idle"
							? mode === "capture"
								? "Captur"
								: formatClock(currentTime)
							: formatClock(elapsed)}
					</span>
				</div>

				<div className="flex items-center gap-2">
					{recState === "idle" && (
						<button
							type="button"
							onClick={() => fileInputRef.current?.click()}
							title="Open local video"
							className="h-7 px-3 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-xs font-medium text-white transition-colors"
						>
							Open
						</button>
					)}
					{mode === "edit" && (
						<button
							type="button"
							onClick={resetToCapture}
							className="h-7 px-3 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-xs font-medium text-white transition-colors"
						>
							New
						</button>
					)}
					{camEnabled && mode === "capture" ? (
						<div className="w-7 h-7 rounded-full overflow-hidden border border-white/20 bg-[#1C1C1E]">
							<video
								ref={topCamBubbleRef}
								autoPlay
								muted
								playsInline
								className="w-full h-full object-cover"
							/>
						</div>
					) : (
						<div className="w-7 h-7 rounded-full bg-[#1C1C1E] flex items-center justify-center">
							<svg
								aria-hidden="true"
								viewBox="0 0 24 24"
								className="w-4 h-4 text-white fill-current"
							>
								<path d="M15 8v8H5V8h10m1-2H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4V7a1 1 0 0 0-1-1z" />
							</svg>
						</div>
					)}
				</div>
			</header>

			{/* Main Rounded White Hardware Frame */}
			<div className="w-full max-w-4xl bg-white rounded-[38px] p-4 sm:p-5 border border-[#E5E5EA] shadow-[0_18px_50px_rgba(0,0,0,0.06)] flex flex-col gap-4">
				{error && (
					<div className="w-full rounded-2xl bg-[#FFF0F0] border border-[#FF3B30]/30 px-4 py-2.5 text-xs text-[#C62828] flex items-center justify-between">
						<span>{error}</span>
						<button
							type="button"
							onClick={() => setError(null)}
							className="font-medium text-[#09090B] ml-4"
						>
							Dismiss
						</button>
					</div>
				)}

				{mode === "capture" ? (
					<>
						{/* Clean 16:9 Viewfinder */}
						<div className="relative w-full aspect-video rounded-[26px] bg-[#0A0A0B] overflow-hidden flex items-center justify-center">
							<video
								ref={previewVideoRef}
								autoPlay
								muted
								playsInline
								className={`w-full h-full object-contain ${
									recState === "idle" ? "hidden" : "block"
								}`}
							/>

							{recState === "idle" && (
								<div className="flex flex-col items-center gap-2.5 text-center px-6">
									<div className="w-11 h-11 rounded-full bg-[#3D1214] flex items-center justify-center">
										<span className="w-4 h-4 rounded-full bg-[#FF3B30]" />
									</div>
									<p className="text-sm font-medium text-white">
										Ready to record screen
									</p>
									<p className="text-xs text-[#8E8E93]">
										Local capture &amp; basic trim
									</p>
								</div>
							)}

							{recState !== "idle" && (
								<div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/85 flex items-center gap-2 text-xs font-medium text-white tabular-nums">
									<span
										className={`w-2.5 h-2.5 rounded-full ${
											recState === "recording"
												? "bg-[#FF3B30] animate-pulse"
												: "bg-[#8E8E93]"
										}`}
									/>
									<span>{recState === "recording" ? "REC" : "PAUSED"}</span>
								</div>
							)}
						</div>

						{/* Expanded Pure Black Dynamic Island Pod */}
						<div className="w-full rounded-[34px] bg-black text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
							<div className="flex flex-col gap-3">
								<div className="flex items-center gap-2.5">
									<span
										className={`w-3 h-3 rounded-full bg-[#FF3B30] ${
											recState === "recording" ? "animate-pulse" : ""
										}`}
									/>
									<span className="text-sm font-medium tabular-nums text-white">
										{formatClock(elapsed)}
									</span>
								</div>

								<div className="text-2xl font-bold tracking-tight leading-none text-white">
									{recState === "idle"
										? "Record"
										: recState === "recording"
											? "Recording"
											: "Paused"}
								</div>

								<div className="flex items-center gap-2.5 pt-1">
									{recState === "idle" ? (
										<button
											type="button"
											onClick={startRecording}
											aria-label="Start recording"
											className="w-12 h-12 rounded-full bg-[#3D1214] hover:bg-[#4F171A] flex items-center justify-center transition-colors"
										>
											<span className="w-4 h-4 rounded-full bg-[#FF3B30]" />
										</button>
									) : (
										<button
											type="button"
											onClick={stopRecording}
											aria-label="Stop recording"
											className="w-12 h-12 rounded-full bg-[#3D1214] hover:bg-[#4F171A] flex items-center justify-center transition-colors"
										>
											<span className="w-4 h-4 rounded-[4px] bg-[#FF3B30]" />
										</button>
									)}

									<button
										type="button"
										disabled={recState === "idle"}
										onClick={togglePause}
										aria-label={
											recState === "paused" ? "Resume recording" : "Pause"
										}
										className="w-12 h-12 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] disabled:opacity-40 flex items-center justify-center transition-colors"
									>
										{recState === "paused" ? (
											<svg
												aria-hidden="true"
												viewBox="0 0 24 24"
												className="w-5 h-5 text-white fill-current"
											>
												<path d="M8 5v14l11-7z" />
											</svg>
										) : (
											<svg
												aria-hidden="true"
												viewBox="0 0 24 24"
												className="w-5 h-5 text-white fill-current"
											>
												<path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" />
											</svg>
										)}
									</button>

									<button
										type="button"
										disabled={recState !== "idle"}
										onClick={() => setMicEnabled((v) => !v)}
										aria-label={micEnabled ? "Mute mic" : "Enable mic"}
										className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 ${
											micEnabled
												? "bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white"
												: "bg-[#1C1C1E] text-[#636366]"
										}`}
									>
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											className="w-5 h-5 fill-current"
										>
											{micEnabled ? (
												<path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V19H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-3.1A5 5 0 0 0 17 11z" />
											) : (
												<path d="M19 11a1 1 0 1 0-2 0 4.9 4.9 0 0 1-.54 2.24l1.48 1.48A6.9 6.9 0 0 0 19 11zM15 11V6a3 3 0 0 0-5.47-1.7l5.3 5.3c.11-.19.17-.39.17-.6zM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.87 2.34l1.64 1.64A4.9 4.9 0 0 1 12 16a5 5 0 0 1-5-5 1 1 0 1 0-2 0 7 7 0 0 0 6 6.92V19H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-1.08c.91-.13 1.77-.44 2.53-.9l4.2 4.21L21 19.95 4.27 3z" />
											)}
										</svg>
									</button>

									<button
										type="button"
										disabled={recState !== "idle"}
										onClick={() => setCamEnabled((v) => !v)}
										aria-label={camEnabled ? "Disable camera" : "Enable camera"}
										className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 ${
											camEnabled
												? "bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white"
												: "bg-[#1C1C1E] text-[#636366]"
										}`}
									>
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											className="w-5 h-5 fill-current"
										>
											<path d="M15 8v8H5V8h10m1-2H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4V7a1 1 0 0 0-1-1z" />
										</svg>
									</button>
								</div>
							</div>

							<TickGauge label="1×" />

							{camEnabled && (
								<div className="w-36 sm:w-44 aspect-[4/3] rounded-[24px] bg-[#1C1C1E] overflow-hidden border border-white/10 shrink-0">
									<video
										ref={camPreviewRef}
										autoPlay
										muted
										playsInline
										className="w-full h-full object-cover"
									/>
								</div>
							)}
						</div>
					</>
				) : (
					<>
						{/* Edit Preview */}
						<div className="w-full aspect-video rounded-[26px] bg-black overflow-hidden flex items-center justify-center">
							{clipUrl && (
								<video
									ref={editVideoRef}
									src={clipUrl}
									muted={muted}
									playsInline
									onLoadedMetadata={(e) => {
										const d = e.currentTarget.duration;
										if (Number.isFinite(d) && d > 0) {
											setDuration(d);
											setInTime(0);
											setOutTime(d);
										}
									}}
									onClick={togglePlayback}
									className="w-full h-full object-contain cursor-pointer"
								/>
							)}
						</div>

						{/* Expanded Black Dynamic Island Trim Pod */}
						<div className="w-full rounded-[34px] bg-black text-white p-5 flex flex-col gap-4">
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div className="flex items-center gap-2.5">
									<button
										type="button"
										onClick={togglePlayback}
										aria-label={playing ? "Pause" : "Play"}
										className="w-11 h-11 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] flex items-center justify-center text-white transition-colors"
									>
										{playing ? (
											<svg
												aria-hidden="true"
												viewBox="0 0 24 24"
												className="w-5 h-5 fill-current"
											>
												<path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" />
											</svg>
										) : (
											<svg
												aria-hidden="true"
												viewBox="0 0 24 24"
												className="w-5 h-5 fill-current"
											>
												<path d="M8 5v14l11-7z" />
											</svg>
										)}
									</button>

									<button
										type="button"
										onClick={() => setMuted((m) => !m)}
										aria-label={muted ? "Unmute" : "Mute"}
										className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
											muted
												? "bg-[#1C1C1E] text-[#636366]"
												: "bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white"
										}`}
									>
										<svg
											aria-hidden="true"
											viewBox="0 0 24 24"
											className="w-5 h-5 fill-current"
										>
											{muted ? (
												<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
											) : (
												<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
											)}
										</svg>
									</button>
								</div>

								<div className="flex items-center gap-2 tabular-nums text-sm font-medium">
									<span className="w-2.5 h-2.5 rounded-full bg-[#FF3B30]" />
									<span className="text-white">{formatClock(currentTime)}</span>
									<span className="text-[#636366]">/</span>
									<span className="text-[#8E8E93]">
										{formatClock(duration)}
									</span>
								</div>

								<button
									type="button"
									disabled={exportProgress !== null || duration <= 0}
									onClick={handleExport}
									className="h-11 px-5 rounded-full bg-[#3D1214] hover:bg-[#4F171A] text-[#FF3B30] font-medium text-sm disabled:opacity-40 flex items-center gap-2 transition-colors"
								>
									<span className="w-2.5 h-2.5 rounded-full bg-[#FF3B30]" />
									{exportProgress !== null
										? `Exporting ${exportProgress}%`
										: "Export"}
								</button>
							</div>

							{/* Tick-Mark Trim Scrubber */}
							<div
								ref={timelineRef}
								role="slider"
								tabIndex={0}
								aria-label="Trim timeline scrubber"
								aria-valuemin={0}
								aria-valuemax={Math.round(duration * 10) / 10}
								aria-valuenow={Math.round(currentTime * 10) / 10}
								onClick={(e) => {
									if (!timelineRef.current || duration <= 0) return;
									const rect = timelineRef.current.getBoundingClientRect();
									const pct = Math.max(
										0,
										Math.min(1, (e.clientX - rect.left) / rect.width),
									);
									seekTo(pct * duration);
								}}
								onKeyDown={(e) => {
									if (e.key === "ArrowLeft") {
										e.preventDefault();
										seekTo(currentTime - 1);
									} else if (e.key === "ArrowRight") {
										e.preventDefault();
										seekTo(currentTime + 1);
									}
								}}
								className="relative h-12 w-full rounded-2xl bg-[#1C1C1E] cursor-pointer select-none overflow-hidden flex items-center justify-between px-3 focus:outline-none focus:ring-1 focus:ring-white/40"
							>
								{/* Tick marks */}
								{SCRUBBER_TICKS.map((tick) => (
									<span
										key={`tick-${tick}`}
										className={`w-[1.5px] rounded-full ${
											tick % 5 === 0 ? "h-4 bg-[#636366]" : "h-2 bg-[#3A3A3C]"
										}`}
									/>
								))}

								{/* Active trim range */}
								<div
									className="absolute top-0 bottom-0 bg-white/10 border-x-2 border-white pointer-events-none"
									style={{
										left: `${trimStartPct}%`,
										width: `${Math.max(0, trimEndPct - trimStartPct)}%`,
									}}
								/>

								{/* Coral-red playhead */}
								<div
									className="absolute top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#FF3B30] pointer-events-none"
									style={{ left: `${playheadPct}%` }}
								/>
							</div>

							{/* Trim Buttons & Timecodes */}
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div className="flex items-center gap-2">
									<button
										type="button"
										onClick={() =>
											setInTime(
												Math.min(currentTime, Math.max(0, outTime - 0.1)),
											)
										}
										className="h-8 px-3.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-xs font-medium text-white transition-colors"
									>
										Set In
									</button>
									<button
										type="button"
										onClick={() =>
											setOutTime(
												Math.max(currentTime, Math.min(duration, inTime + 0.1)),
											)
										}
										className="h-8 px-3.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-xs font-medium text-white transition-colors"
									>
										Set Out
									</button>
									<button
										type="button"
										onClick={() => {
											setInTime(0);
											setOutTime(duration);
										}}
										className="h-8 px-3.5 rounded-full bg-[#1C1C1E] hover:bg-[#2C2C2E] text-xs font-medium text-[#8E8E93] hover:text-white transition-colors"
									>
										Reset
									</button>
								</div>

								<div className="flex items-center gap-4 text-xs tabular-nums text-[#8E8E93]">
									<span>IN {formatClock(inTime)}</span>
									<span>OUT {formatClock(outTime)}</span>
									<span className="text-white font-medium">
										LEN {formatClock(Math.max(0, outTime - inTime))}
									</span>
								</div>
							</div>
						</div>
					</>
				)}
			</div>
		</div>
	);
}
