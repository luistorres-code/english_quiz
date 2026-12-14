import { Link } from "react-router";
import { motion } from "motion/react";
import { ALL, DECKS, LECTURAS, POINTS, SLANG, TONE } from "../data/load";
import { newLeftToday, useProgress } from "../lib/storage";
import { BACKLOG_LIMIT, dueCount, ROUND_SIZE } from "../lib/pace";
import { nextDue, summarize } from "../lib/session";
import { SKILLS, skillSummary } from "../lib/skills";
import { formatInterval } from "../lib/dates";
import { nextBatch, topicProgress } from "../lib/learn";
import { BATCH } from "./Learn.jsx";
import { greeting, COPY } from "../lib/copy";
import { ease, list, listItem } from "../lib/motion";
import { Page, buttonClass } from "../components/Page.jsx";
import { Medusa, Wordmark } from "../components/Seal.jsx";
import Streak from "../components/Streak.jsx";
import SearchIcon from "../components/SearchIcon.jsx";

const card = "rounded-3xl border border-line bg-surface p-5 shadow-soft transition-transform active:scale-[.99] md:p-6";

function SkillRow({ counts, total, tone }) {
	return (
		<dl className="mt-4 grid grid-cols-3 gap-3">
			{SKILLS.map(({ key, label }) => (
				<div key={key}>
					<dt className="flex justify-between text-[11px] text-muted">
						<span>{label}</span>
						<span className="tabular-nums">{counts[key]}</span>
					</dt>
					<dd className="mt-1 h-1 overflow-hidden rounded-full bg-ink/6">
						<div className={`h-full rounded-full opacity-60 ${TONE[tone].bg}`} style={{ width: `${total ? (counts[key] / total) * 100 : 0}%` }} />
					</dd>
				</div>
			))}
		</dl>
	);
}

export default function Home() {
	const progress = useProgress();
	const now = new Date();
	const decks = DECKS.map((d) => ({ deck: d, ...summarize(d.items, progress.cards, now) }));
	const due = decks.reduce((n, d) => n + d.due, 0);
	const newLeft = newLeftToday(progress, now);
	const backlog = dueCount(progress.cards, now);
	const paused = backlog > BACKLOG_LIMIT;
	const mixedNew = progress.settings.nuevas === "mezcladas";
	const fresh = mixedNew
		? Math.min(
				newLeft,
				decks.reduce((n, d) => n + d.fresh, 0),
			)
		: 0;
	const pending = due + fresh;
	const batches = DECKS.map((deck) => {
		const { items, category } = nextBatch(deck.items, progress.cards, { size: Math.min(BATCH, newLeft) });
		return { deck, count: items.length, category, ...topicProgress(deck.items, progress.cards, category) };
	}).filter((b) => b.count > 0);
	const anyUnseen = decks.some((d) => d.fresh > 0);
	const seen = decks.reduce((n, d) => n + d.total - d.fresh, 0);
	const readingsDone = LECTURAS.filter((l) => progress.lecturas[l.id]).length;
	const upcoming = pending === 0 ? nextDue(ALL.items, progress.cards, now) : null;
	const skills = progress.skills ?? {};

	return (
		<Page>
			<header className="mb-6 flex items-end justify-between gap-4 md:mb-8">
				<div>
					<p lang="en" className="mb-1 text-sm text-muted">
						{greeting(now)}
					</p>
					<h1 className="flex items-center gap-2 text-[2.2rem] leading-none md:text-[2.7rem]">
						<Medusa className="-ml-1 size-12 md:size-14" />
						<Wordmark />
					</h1>
				</div>
				<Streak days={progress.days} now={now} />
			</header>

			<motion.div variants={list} initial="initial" animate="animate" className="grid grid-cols-1 gap-4 md:gap-5">
				<motion.div variants={listItem}>
					<Link to="/buscar" className="flex min-h-13 items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-muted shadow-soft transition-colors hover:text-ink">
						<SearchIcon className="size-4.5" />
						<span className="text-[15px]">¿Cómo se dice…?</span>
					</Link>
				</motion.div>

				<motion.section variants={listItem} className="relative overflow-hidden rounded-3xl bg-deep p-6 text-deep-ink shadow-soft md:p-8">
					<span aria-hidden lang="en" className="pointer-events-none absolute -top-5 -right-2 font-wordmark text-[6.5rem] leading-none opacity-[.07]">
						Today
					</span>
					<p className="text-sm opacity-70">Para hoy</p>

					<div className="mt-3">
						<p className="text-xs font-semibold tracking-[.16em] uppercase opacity-60">1 · Repasar</p>
						{pending > 0 ? (
							<>
								<p className="mt-1 font-display text-5xl leading-none tabular-nums">{pending}</p>
								<p className="mt-2 text-sm opacity-80">
									{due} {due === 1 ? "repaso" : "repasos"}
									{fresh > 0 && ` · ${fresh} ${fresh === 1 ? "nueva mezclada" : "nuevas mezcladas"}`}
								</p>
								<Link to="/s/todo/estudiar" className={`${buttonClass("primary")} mt-4 w-full bg-deep-ink! text-deep! md:w-auto`}>
									{pending > ROUND_SIZE ? `Empezar ronda de ${ROUND_SIZE}` : "Empezar repaso"}
								</Link>
							</>
						) : (
							<>
								<p className="mt-1 font-display text-xl leading-snug">{COPY.empty[0]}</p>
								{upcoming && (
									<p className="mt-1 text-sm opacity-80">
										Próximo repaso en {formatInterval(upcoming.at - now)} · {upcoming.count} {upcoming.count === 1 ? "tarjeta" : "tarjetas"}
									</p>
								)}
							</>
						)}
					</div>

					<div className="mt-6 border-t border-deep-ink/15 pt-5">
						<p className="text-xs font-semibold tracking-[.16em] uppercase opacity-60">2 · Aprender</p>
						{batches.length > 0 ? (
							<>
								<p className="mt-1 text-sm opacity-80">
									Te {newLeft === 1 ? "queda" : "quedan"} {newLeft} {newLeft === 1 ? "nueva" : "nuevas"} hoy. Lotes chicos: la ves, la reconoces y la escribes.
								</p>
								<div className="mt-4 grid gap-2.5 md:grid-cols-2">
									{batches.map((b) => (
										<Link key={b.deck.key} to={`/s/${b.deck.key}/aprender${b.category ? `?categoria=${encodeURIComponent(b.category)}` : ""}`} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-deep-ink/20 px-4 py-3 transition-colors hover:bg-deep-ink/10">
											<span className="min-w-0">
												<span className="block truncate font-semibold">{b.category ?? b.deck.title}</span>
												<span className="block text-xs opacity-70">
													{b.category ? `${b.deck.title} · ` : ""}
													{b.seen}/{b.total} vistas
												</span>
											</span>
											<span className="shrink-0 text-sm tabular-nums opacity-80">{b.count} →</span>
										</Link>
									))}
								</div>
							</>
						) : (
							<p className="mt-1 text-sm opacity-80">
								{paused
									? `En pausa: tienes ${backlog} repasos pendientes. Las nuevas vuelven cuando bajen de ${BACKLOG_LIMIT}, para que no se te junte todo.`
									: anyUnseen
										? "Listo por hoy. Lo nuevo se fija en el repaso de más tarde; mañana siguen más."
										: "Ya viste todo. Solo queda repasar."}
							</p>
						)}
						{pending === 0 && (
							<Link to="/s/todo/estudiar?modo=libre" className="mt-4 inline-block text-sm font-semibold underline-offset-4 opacity-80 hover:underline">
								Tarjetas libres →
							</Link>
						)}
					</div>
				</motion.section>

				<div className="grid gap-4 md:grid-cols-3 md:gap-5">
					{decks.map(({ deck, due, fresh, learned, total }) => (
						<motion.div key={deck.key} variants={listItem}>
							<Link to={`/s/${deck.key}`} className={`block ${card}`}>
								<div className="flex flex-wrap items-start justify-between gap-2">
									<div>
										<h2 className="font-display text-xl leading-tight">{deck.title}</h2>
										<p lang="en" className={`mt-0.5 text-sm ${TONE[deck.tone].text}`}>
											{deck.en}
										</p>
									</div>
									<span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[deck.tone].soft} ${TONE[deck.tone].text}`}>{due > 0 ? `${due} hoy` : `${fresh} nuevas`}</span>
								</div>
								<div className="mt-6">
									<div className="mb-1.5 flex justify-between text-xs text-muted">
										<span>Aprendidas</span>
										<span className="tabular-nums">
											{learned} / {total}
										</span>
									</div>
									<div className="h-1.5 overflow-hidden rounded-full bg-ink/6">
										<motion.div className={`h-full rounded-full ${TONE[deck.tone].bg}`} initial={{ width: 0 }} animate={{ width: `${total ? (learned / total) * 100 : 0}%` }} transition={{ duration: 0.8, ease, delay: 0.2 }} />
									</div>
									<SkillRow counts={skillSummary(deck.items, skills)} total={total} tone={deck.tone} />
								</div>
							</Link>
						</motion.div>
					))}
				</div>

				<div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
					<motion.div variants={listItem}>
						<Link to="/gramatica" className={`flex h-full items-center justify-between gap-4 ${card}`}>
							<span>
								<span className="block font-display text-xl leading-tight">Gramática</span>
								<span className="mt-0.5 block text-sm text-muted">{POINTS.length} temas con explicación y práctica</span>
							</span>
							<span lang="en" className="text-sm text-jelly">
								Grammar
							</span>
						</Link>
					</motion.div>
					<motion.div variants={listItem}>
						<Link to="/lecturas" className={`flex h-full items-center justify-between gap-4 ${card}`}>
							<span>
								<span className="block font-display text-xl leading-tight">Lecturas</span>
								<span className="mt-0.5 block text-sm text-muted">
									{readingsDone} de {LECTURAS.length} leídas
								</span>
							</span>
							<span lang="en" className="text-sm text-ocean">
								Reading
							</span>
						</Link>
					</motion.div>
					<motion.div variants={listItem}>
						<Link to="/slang" className={`flex h-full items-center justify-between gap-4 ${card}`}>
							<span>
								<span className="block font-display text-xl leading-tight">Slang</span>
								<span className="mt-0.5 block text-sm text-muted">{SLANG.length} expresiones · fuera del repaso</span>
							</span>
							<span lang="en" className="text-sm text-coral">
								Dude!
							</span>
						</Link>
					</motion.div>
				</div>

				<motion.div variants={listItem}>
					<Link to="/simulacro" className={`flex items-center justify-between gap-4 ${card} ${seen < 6 ? "pointer-events-none opacity-50" : ""}`} aria-disabled={seen < 6}>
						<span>
							<span className="block font-display text-xl leading-tight">Simulacro</span>
							<span className="mt-0.5 block text-sm text-muted">20 preguntas revueltas de lo que ya viste: escribir y escuchar.</span>
						</span>
						<span lang="en" className="text-sm text-muted">
							Test
						</span>
					</Link>
				</motion.div>
			</motion.div>
		</Page>
	);
}
