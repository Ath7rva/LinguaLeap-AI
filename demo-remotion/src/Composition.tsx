import React from "react";
import { Video } from "@remotion/media";
import {
	AbsoluteFill,
	Easing,
	Sequence,
	interpolate,
	staticFile,
	useCurrentFrame,
} from "remotion";

const INTRO_FRAMES = 240;
const OUTRO_FRAMES = 240;

const SCENES = [
	{
		id: "onboarding",
		kicker: "01 Onboarding",
		title: "A polished start that feels intentional.",
		body:
			"LinguaLeap opens with a clear learner path instead of throwing the user into random prompts. Account setup, language choice, and the first dashboard moment all feel guided.",
		accent: "#B8FF63",
		videoSrc: staticFile("clips/chapter-01.mp4"),
		durationInFrames: 844,
		align: "right" as const,
		stats: ["Fast onboarding", "Focused UI", "Low-friction first step"],
	},
	{
		id: "curriculum",
		kicker: "02 Curriculum",
		title: "Structured lessons, not AI chaos.",
		body:
			"The learning path is level-based, lesson-based, and visibly progressive. That makes the product feel closer to a real platform than a novelty chatbot.",
		accent: "#FFD166",
		videoSrc: staticFile("clips/chapter-02.mp4"),
		durationInFrames: 1088,
		align: "left" as const,
		stats: ["Levels and unlocks", "Quizzes and review", "Curriculum-first flow"],
	},
	{
		id: "practice",
		kicker: "03 Practice",
		title: "Tutor chat with real learning tools around it.",
		body:
			"This section shows the product at its strongest: tutor chat, translation, speaking support, quizzes, and a practice hub that feels like an actual study environment.",
		accent: "#8AD8FF",
		videoSrc: staticFile("clips/chapter-03.mp4"),
		durationInFrames: 1090,
		align: "right" as const,
		stats: ["Groq tutor", "Translation panel", "Practice hub"],
	},
	{
		id: "analytics",
		kicker: "04 Analytics",
		title: "Research and analytics with a cleaner story.",
		body:
			"Progress, scoring, privacy decisions, and experiment-facing views turn the app into more than a student project. It starts to look like a defensible product system.",
		accent: "#FFB4A2",
		videoSrc: staticFile("clips/chapter-04.mp4"),
		durationInFrames: 1028,
		align: "left" as const,
		stats: ["Progress metrics", "Research controls", "Export-ready thinking"],
	},
	{
		id: "research",
		kicker: "05 Research",
		title: "Interview-ready depth beyond the interface.",
		body:
			"Behind the learner journey, LinguaLeap also shows research workflows, cohort logic, and controlled experimentation ideas that make the project stronger to talk about in interviews.",
		accent: "#D3BCFF",
		videoSrc: staticFile("clips/chapter-05.mp4"),
		durationInFrames: 846,
		align: "right" as const,
		stats: ["Cohorts", "Moderation", "Experiment framing"],
	},
];

const TOTAL_FRAMES =
	INTRO_FRAMES +
	OUTRO_FRAMES +
	SCENES.reduce((sum, scene) => sum + scene.durationInFrames, 0);

const clampEase = {
	extrapolateLeft: "clamp" as const,
	extrapolateRight: "clamp" as const,
};

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

const cinematicGradient =
	"radial-gradient(circle at 15% 12%, rgba(184,255,99,0.16), transparent 26%), radial-gradient(circle at 84% 14%, rgba(138,216,255,0.18), transparent 24%), radial-gradient(circle at 50% 100%, rgba(255,209,102,0.14), transparent 32%), linear-gradient(135deg, #030805 0%, #08110d 28%, #10211b 65%, #0d1a15 100%)";

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

const SceneShell: React.FC<{
	children: React.ReactNode;
	accent: string;
	sceneFrame: number;
}> = ({ children, accent, sceneFrame }) => {
	const glowShift = interpolate(sceneFrame, [0, 240], [-80, 120], clampEase);
	const beamOpacity = interpolate(sceneFrame, [0, 30, 210, 260], [0, 0.5, 0.5, 0], {
		...clampEase,
		easing: easeInOut,
	});
	const beamX = interpolate(sceneFrame, [0, 260], [-180, 220], {
		...clampEase,
		easing: easeInOut,
	});

	return (
		<AbsoluteFill style={{ background: cinematicGradient, overflow: "hidden" }}>
			<div
				style={{
					position: "absolute",
					inset: 0,
					background:
						"linear-gradient(180deg, rgba(255,255,255,0.035), rgba(255,255,255,0) 24%, rgba(255,255,255,0.04) 100%)",
				}}
			/>
			<div
				style={{
					position: "absolute",
					left: -240,
					top: -120,
					width: 700,
					height: 700,
					borderRadius: "50%",
					background: `${accent}1f`,
					filter: "blur(80px)",
					translate: `${glowShift}px 0px`,
				}}
			/>
			<div
				style={{
					position: "absolute",
					right: -180,
					bottom: -220,
					width: 760,
					height: 760,
					borderRadius: "50%",
					background: `${accent}1a`,
					filter: "blur(110px)",
					translate: `${-glowShift * 0.7}px 0px`,
				}}
			/>
			<div
				style={{
					position: "absolute",
					left: "-12%",
					top: "20%",
					width: "124%",
					height: 220,
					rotate: "-12deg",
					background:
						"linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.08), rgba(255,255,255,0))",
					filter: "blur(18px)",
					opacity: beamOpacity,
					translate: `${beamX}px 0px`,
				}}
			/>
			{children}
		</AbsoluteFill>
	);
};

const ProgressRail: React.FC<{ accent: string; progress: number }> = ({
	accent,
	progress,
}) => {
	return (
		<div
			style={{
				position: "absolute",
				left: 96,
				right: 96,
				bottom: 52,
				display: "flex",
				alignItems: "center",
				gap: 24,
			}}
		>
			<div
				style={{
					fontSize: 20,
					fontWeight: 700,
					letterSpacing: "0.16em",
					textTransform: "uppercase",
					color: accent,
					width: 160,
				}}
			>
				LinguaLeap AI
			</div>
			<div
				style={{
					flex: 1,
					height: 8,
					borderRadius: 999,
					background: "rgba(255,255,255,0.12)",
					overflow: "hidden",
				}}
			>
				<div
					style={{
						width: formatPercent(progress),
						height: "100%",
						borderRadius: 999,
						background: `linear-gradient(90deg, ${accent}, rgba(255,255,255,0.92))`,
					}}
				/>
			</div>
			<div
				style={{
					fontSize: 19,
					fontWeight: 600,
					color: "rgba(247, 248, 242, 0.75)",
					width: 80,
					textAlign: "right",
				}}
			>
				{formatPercent(progress)}
			</div>
		</div>
	);
};

const IntroScene: React.FC = () => {
	const frame = useCurrentFrame();
	const opacity = interpolate(frame, [0, 20, 200, 239], [0, 1, 1, 0], {
		...clampEase,
		easing: easeOut,
	});
	const titleY = interpolate(frame, [0, 42], [80, 0], {
		...clampEase,
		easing: easeOut,
	});
	const cardScale = interpolate(frame, [0, 52, 180], [0.94, 1, 1.04], {
		...clampEase,
		easing: easeInOut,
	});

	return (
		<SceneShell accent="#B8FF63" sceneFrame={frame}>
			<div
				style={{
					position: "absolute",
					inset: 0,
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					padding: "130px 110px 120px",
					opacity,
				}}
			>
				<div style={{ width: 760 }}>
					<div
						style={{
							fontSize: 22,
							fontWeight: 700,
							letterSpacing: "0.28em",
							textTransform: "uppercase",
							color: "#B8FF63",
						}}
					>
						Language Learning Platform
					</div>
					<div
						style={{
							marginTop: 26,
							fontSize: 108,
							lineHeight: 0.92,
							fontWeight: 800,
							letterSpacing: "-0.06em",
							color: "#F8FBF4",
							translate: `0 ${titleY}px`,
						}}
					>
						LinguaLeap AI
						<br />
						rebuilt as a real
						<br />
						product story.
					</div>
					<div
						style={{
							marginTop: 30,
							fontSize: 34,
							lineHeight: 1.38,
							color: "rgba(248,251,244,0.8)",
							maxWidth: 660,
						}}
					>
						A smoother 60fps demo focused on product depth, learning flow,
						and interview-ready execution.
					</div>
				</div>

				<div
					style={{
						position: "relative",
						width: 760,
						height: 470,
						borderRadius: 40,
						background: "rgba(255,255,255,0.08)",
						border: "1px solid rgba(255,255,255,0.12)",
						boxShadow: "0 36px 120px rgba(0,0,0,0.35)",
						backdropFilter: "blur(18px)",
						overflow: "hidden",
						scale: String(cardScale),
					}}
				>
					<div
						style={{
							position: "absolute",
							inset: 18,
							borderRadius: 28,
							background:
								"linear-gradient(135deg, rgba(17,32,25,0.94), rgba(10,20,15,0.88))",
							overflow: "hidden",
						}}
					>
						<div
							style={{
								position: "absolute",
								left: 30,
								top: 26,
								fontSize: 18,
								letterSpacing: "0.2em",
								textTransform: "uppercase",
								color: "rgba(184,255,99,0.92)",
								fontWeight: 700,
							}}
						>
							Product demo
						</div>
						<div
							style={{
								position: "absolute",
								left: 30,
								top: 72,
								right: 30,
								height: 1,
								background: "rgba(255,255,255,0.08)",
							}}
						/>
						<div
							style={{
								position: "absolute",
								left: 30,
								bottom: 34,
								fontSize: 58,
								lineHeight: 0.96,
								fontWeight: 750,
								letterSpacing: "-0.05em",
								color: "#F8FBF4",
								maxWidth: 430,
							}}
						>
							AI tutor,
							<br />
							curriculum,
							<br />
							analytics,
							<br />
							research.
						</div>
						<div
							style={{
								position: "absolute",
								right: 34,
								top: 110,
								width: 250,
								height: 250,
								borderRadius: "50%",
								border: "1px solid rgba(184,255,99,0.22)",
							}}
						/>
						<div
							style={{
								position: "absolute",
								right: 84,
								top: 160,
								width: 150,
								height: 150,
								borderRadius: "50%",
								border: "1px solid rgba(138,216,255,0.22)",
							}}
						/>
						<div
							style={{
								position: "absolute",
								right: 130,
								top: 206,
								width: 58,
								height: 58,
								borderRadius: "50%",
								background: "#B8FF63",
								boxShadow: "0 0 30px rgba(184,255,99,0.65)",
							}}
						/>
					</div>
				</div>
			</div>

			<ProgressRail accent="#B8FF63" progress={0.05} />
		</SceneShell>
	);
};

const FeatureScene: React.FC<{
	scene: (typeof SCENES)[number];
	startFrame: number;
}> = ({ scene, startFrame }) => {
	const frame = useCurrentFrame();
	const progress = (startFrame + frame) / TOTAL_FRAMES;
	const contentOpacity = interpolate(frame, [0, 28], [0, 1], {
		...clampEase,
		easing: easeOut,
	});
	const contentY = interpolate(frame, [0, 34], [58, 0], {
		...clampEase,
		easing: easeOut,
	});
	const videoOpacity = interpolate(frame, [0, 22], [0, 1], {
		...clampEase,
		easing: easeOut,
	});
	const videoScale = interpolate(
		frame,
		[0, scene.durationInFrames * 0.68, scene.durationInFrames - 1],
		[1.06, 1.015, 1],
		{ ...clampEase, easing: easeInOut },
	);
	const videoRotate = scene.align === "right"
		? interpolate(frame, [0, 40], [2.2, 0.4], { ...clampEase, easing: easeOut })
		: interpolate(frame, [0, 40], [-2.2, -0.4], { ...clampEase, easing: easeOut });
	const videoX = scene.align === "right"
		? interpolate(frame, [0, scene.durationInFrames - 1], [14, -24], clampEase)
		: interpolate(frame, [0, scene.durationInFrames - 1], [-14, 24], clampEase);

	const textLeft = scene.align === "right" ? 104 : 1120;
	const textWidth = scene.align === "right" ? 690 : 640;
	const cardLeft = scene.align === "right" ? 1020 : 90;

	return (
		<SceneShell accent={scene.accent} sceneFrame={frame}>
			<div
				style={{
					position: "absolute",
					inset: 0,
					padding: "88px 90px 120px",
				}}
			>
				<div
					style={{
						position: "absolute",
						left: textLeft,
						top: 126,
						width: textWidth,
						opacity: contentOpacity,
						translate: `0 ${contentY}px`,
					}}
				>
					<div
						style={{
							fontSize: 21,
							fontWeight: 700,
							letterSpacing: "0.24em",
							textTransform: "uppercase",
							color: scene.accent,
						}}
					>
						{scene.kicker}
					</div>
					<div
						style={{
							marginTop: 24,
							fontSize: 92,
							lineHeight: 0.95,
							fontWeight: 800,
							letterSpacing: "-0.06em",
							color: "#F8FBF4",
							maxWidth: 640,
						}}
					>
						{scene.title}
					</div>
					<div
						style={{
							marginTop: 28,
							fontSize: 32,
							lineHeight: 1.42,
							color: "rgba(248,251,244,0.8)",
							maxWidth: 620,
						}}
					>
						{scene.body}
					</div>
					<div
						style={{
							display: "flex",
							flexWrap: "wrap",
							gap: 14,
							marginTop: 34,
						}}
					>
						{scene.stats.map((tag) => (
							<div
								key={tag}
								style={{
									padding: "14px 20px",
									borderRadius: 999,
									background: "rgba(255,255,255,0.08)",
									border: "1px solid rgba(255,255,255,0.12)",
									fontSize: 22,
									color: "#F8FBF4",
									fontWeight: 600,
								}}
							>
								{tag}
							</div>
						))}
					</div>
				</div>

				<div
					style={{
						position: "absolute",
						left: cardLeft,
						top: 120,
						width: 810,
						height: 520,
						opacity: videoOpacity,
					}}
				>
					<div
						style={{
							position: "absolute",
							inset: 0,
							borderRadius: 42,
							background: "rgba(255,255,255,0.07)",
							border: "1px solid rgba(255,255,255,0.12)",
							boxShadow: "0 42px 120px rgba(0,0,0,0.34)",
							backdropFilter: "blur(18px)",
							rotate: `${videoRotate}deg`,
							scale: String(videoScale),
							translate: `${videoX}px 0px`,
							overflow: "hidden",
						}}
					>
						<div
							style={{
								position: "absolute",
								inset: 18,
								borderRadius: 30,
								overflow: "hidden",
								background: "#07100c",
								border: "1px solid rgba(255,255,255,0.08)",
							}}
						>
							<div
								style={{
									position: "absolute",
									left: 0,
									right: 0,
									top: 0,
									height: 54,
									background:
										"linear-gradient(180deg, rgba(11,23,17,0.94), rgba(11,23,17,0.78))",
									zIndex: 2,
								}}
							/>
							<div
								style={{
									position: "absolute",
									left: 24,
									top: 18,
									display: "flex",
									gap: 10,
									zIndex: 3,
								}}
							>
								{["#FF6F61", "#FFD166", "#B8FF63"].map((dot) => (
									<div
										key={dot}
										style={{
											width: 12,
											height: 12,
											borderRadius: "50%",
											background: dot,
										}}
									/>
								))}
							</div>
							<Video
								src={scene.videoSrc}
								objectFit="cover"
								style={{
									width: "100%",
									height: "100%",
									scale: String(interpolate(frame, [0, scene.durationInFrames - 1], [1, 1.03], clampEase)),
								}}
							/>
							<div
								style={{
									position: "absolute",
									inset: 0,
									background:
										"linear-gradient(180deg, rgba(5,10,8,0.05), rgba(5,10,8,0.01) 28%, rgba(5,10,8,0.24) 100%)",
								}}
							/>
						</div>
					</div>

					<div
						style={{
							position: "absolute",
							right: scene.align === "right" ? -28 : "auto",
							left: scene.align === "right" ? "auto" : -28,
							bottom: -34,
							width: 260,
							padding: 22,
							borderRadius: 28,
							background: "rgba(10,20,15,0.88)",
							border: "1px solid rgba(255,255,255,0.1)",
							boxShadow: "0 26px 70px rgba(0,0,0,0.28)",
							backdropFilter: "blur(14px)",
						}}
					>
						<div
							style={{
								fontSize: 18,
								letterSpacing: "0.18em",
								textTransform: "uppercase",
								color: scene.accent,
								fontWeight: 700,
							}}
						>
							Scene focus
						</div>
						<div
							style={{
								marginTop: 12,
								fontSize: 26,
								lineHeight: 1.2,
								fontWeight: 700,
								color: "#F8FBF4",
							}}
						>
							{scene.kicker.replace(/^\d+\s/, "")}
						</div>
					</div>
				</div>

				<div
					style={{
						position: "absolute",
						right: scene.align === "right" ? 900 : 82,
						top: 40,
						fontSize: 220,
						lineHeight: 1,
						fontWeight: 800,
						letterSpacing: "-0.08em",
						color: "rgba(255,255,255,0.04)",
					}}
				>
					{scene.kicker.slice(0, 2)}
				</div>
			</div>

			<ProgressRail accent={scene.accent} progress={progress} />
		</SceneShell>
	);
};

const OutroScene: React.FC = () => {
	const frame = useCurrentFrame();
	const opacity = interpolate(frame, [0, 20, 220], [0, 1, 1], {
		...clampEase,
		easing: easeOut,
	});
	const scale = interpolate(frame, [0, 60, 239], [0.96, 1, 1.03], {
		...clampEase,
		easing: easeInOut,
	});

	return (
		<SceneShell accent="#B8FF63" sceneFrame={frame}>
			<div
				style={{
					position: "absolute",
					inset: 0,
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					justifyContent: "center",
					padding: "120px 160px",
					textAlign: "center",
					opacity,
					scale: String(scale),
				}}
			>
				<div
					style={{
						fontSize: 22,
						fontWeight: 700,
						letterSpacing: "0.26em",
						textTransform: "uppercase",
						color: "#B8FF63",
					}}
				>
					Final product reel
				</div>
				<div
					style={{
						marginTop: 26,
						fontSize: 112,
						lineHeight: 0.92,
						fontWeight: 800,
						letterSpacing: "-0.06em",
						color: "#F8FBF4",
						maxWidth: 1320,
					}}
				>
					A stronger story for
					<br />
					your resume and interviews.
				</div>
				<div
					style={{
						marginTop: 30,
						fontSize: 34,
						lineHeight: 1.42,
						color: "rgba(248,251,244,0.8)",
						maxWidth: 980,
					}}
				>
					LinguaLeap AI now reads like a complete language-learning product:
					guided onboarding, structured lessons, working AI help, analytics,
					and research-facing depth.
				</div>
			</div>

			<ProgressRail accent="#B8FF63" progress={1} />
		</SceneShell>
	);
};

export const MyComposition: React.FC = () => {
	let cursor = 0;

	return (
		<AbsoluteFill
			style={{
				background: "#050906",
				fontFamily: '"Inter", "Segoe UI", "Trebuchet MS", sans-serif',
			}}
		>
			<Sequence durationInFrames={INTRO_FRAMES}>
				<IntroScene />
			</Sequence>

			{SCENES.map((scene) => {
				const from = INTRO_FRAMES + cursor;
				cursor += scene.durationInFrames;

				return (
					<Sequence key={scene.id} from={from} durationInFrames={scene.durationInFrames}>
						<FeatureScene scene={scene} startFrame={from} />
					</Sequence>
				);
			})}

			<Sequence from={INTRO_FRAMES + cursor} durationInFrames={OUTRO_FRAMES}>
				<OutroScene />
			</Sequence>
		</AbsoluteFill>
	);
};
