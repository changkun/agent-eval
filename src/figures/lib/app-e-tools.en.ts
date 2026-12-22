// The English words of appendix E's catalogue that app-e-tools.ts holds in Chinese only: a
// name, a short label, a licence, a status, a page's label and a usage line, keyed by the
// tool's id, and the cells of its last two lists. Ids, dates, versions and addresses stay in
// app-e-tools.ts; a date here is ISO and printed as December 16, 2026. A field without
// Chinese needs no entry. tools/app-e.ts stops when one is missing or states other numbers.

import { enDates } from "./english.ts";
import { FUNCTIONS, NOT_LISTED, type FunctionRow, type Tool } from "./app-e-tools.ts";

export interface ToolEn { name?: string; label?: string; licence?: string; status?: string; page?: string; usage?: string }

export const TOOLS_EN: Record<string, ToolEn> = {
  hal: { name: "HAL's evaluation harness", status: "archived 2026-07-01" },
  tau2: { name: "τ²-bench's grading code", page: "Changelog 2.0.0 (2026-10-19)" },
  langsmith: { licence: "commercial service, SDK under MIT", status: "SDK 0.17.0 (2026-12-16), old SDK repository archived 2026-11-11" },
  langfuse: { licence: "MIT (except the ee directory)", page: "Announcement of joining ClickHouse" },
  weave: { page: "W&B home page" },
  "otel-genai": { name: "OpenTelemetry semantic conventions for generative AI" },
  "inspect-view": {
    status: "released with Inspect",
    usage: "`inspect view` opens the viewer on local port 7575; it first lists the evaluation runs, a click on a run lists its trials, and a click on a trial opens its transcript",
  },
  "harbor-view": {
    name: "Harbor's viewer", status: "released with Harbor",
    usage: "`harbor view ./jobs` opens the local web viewer, to browse by job and trial",
  },
  scout: { usage: "`scout scan scanner.py -T ./logs --model <model>` runs the scanner on a directory of logs; the results are read in Scout View" },
  docent: { usage: "Deploy it locally by the self-hosting guide in the repository, then import transcripts with the Python SDK `docent` by the quickstart" },
  "caisi-review": {
    name: "CAISI's transcript review tools", status: "the procedure is in an article of November 2025",
    usage: "The article gives the structure of the prompt and the rules for the verdict; build it on your own judge model from them",
  },
  mast: { usage: "Take its failure categories as the start of a coding sheet, annotate a batch by hand, then extend with a judge model" },
  clio: {
    status: "the procedure is in a paper of December 2024",
    usage: "The paper states how it samples and its four layers of privacy protection; build your own process from them",
  },
  "transcripts-py": {
    label: "Companion transcript script",
    usage: "`python3 code/stats/transcripts.py show --project travel --lang en`; add `--key` to print the annotations as well",
  },
  autoeval: { status: "latest commit 2026-03-26, the project page says that four tasks are open until 2026-01-01, and that what follows is undecided", page: "Project page" },
  omnigibson: { name: "OmniGibson (BEHAVIOR-1K)" },
  habitat: { name: "Habitat 3.0 (habitat-lab)" },
  docker: { name: "Docker Engine (moby) and Docker Compose" },
  podman: { page: "Project home page" },
  "docker-sandboxes": {
    licence: "command line and local computing free, cloud paid by use",
    status: "by the documentation on that day", page: "Docker Sandboxes documentation",
  },
  "inspect-k8s": { name: "Inspect's Kubernetes sandbox" },
  "inspect-proxmox": { name: "Inspect's Proxmox sandbox" },
  modal: { licence: "commercial service, client under Apache-2.0", status: "client 1.7.0 (2026-12-01)" },
  e2b: { licence: "commercial service, repository under Apache-2.0, Python SDK under MIT" },
  daytona: {
    licence: "commercial service, SDK under Apache-2.0, command-line tool under AGPL-3.0",
    status: "latest commit of the SDK and the command-line tool 2026-12-15, core development private since June 2026, the original repository archived 2026-10-03",
  },
  litellm: { licence: "MIT (except the enterprise directory)" },
  bloom: { status: "latest commit of petri_bloom 2026-12-16, of the original repository 2026-05-07" },
  verifiers: { name: "verifiers and Environments Hub" },
  "metr-analysis": { name: "METR's eval-analysis-public" },
  stats: { label: "Companion statistics scripts" },
};

// Licences and statuses that many rows share.
const SHARED: Record<string, string> = { 无许可证文件: "no license file", 没有核对: "not checked", 随书: "companion code" };
const shared = (s: string) => SHARED[s] ?? s.replace(/^最近提交 (\S+)$/, "latest commit $1");

export const nameEn = (t: Tool) => TOOLS_EN[t.id]?.name ?? t.name;
export const labelEn = (t: Tool) => (t.label ? TOOLS_EN[t.id]?.label ?? t.label : undefined);
export const licenceEn = (t: Tool) => TOOLS_EN[t.id]?.licence ?? shared(t.licence);
export const statusEn = (t: Tool) => enDates(TOOLS_EN[t.id]?.status ?? shared(t.status));
export const pageEn = (t: Tool) => (t.page ? enDates(TOOLS_EN[t.id]?.page ?? t.page.label) : undefined);
export const usageEn = (t: Tool) => (t.usage ? TOOLS_EN[t.id]?.usage ?? t.usage : undefined);

export const NOT_DOCUMENTED = "not documented";

// In the order of FUNCTIONS.
export const FUNCTIONS_EN: FunctionRow[] = [
  {
    id: "inspect",
    tasks: "Tasks written in Python: dataset, solver, scorer; the sandbox is configured separately",
    graders: "Code; built-in judge model scorers (`model_graded_qa` and others); a score changed by a person keeps its edit history",
    repeats: "Repeats with `epochs`; the reducers include `mean`, `pass_at_k`, and `pass_k_k`; `--seed` works only with some inference providers",
    stats: "`stderr` (by cluster if wanted), `bootstrap_stderr`, `ci()` (t or bootstrap), `ci_wilson()`",
    online: "Production monitoring not documented; while trials run, the experimental Sentinels can be attached to watch calls",
    regrade: "`inspect score` regrades existing logs, and the scores keep their edit history",
  },
  {
    id: "harbor",
    tasks: "A task directory: instruction, environment, verifier; datasets are versioned",
    graders: "Verifier (code); `rewardkit` can be given judge models and agent judges; human grading not documented",
    repeats: "`-k` sets the number of attempts per task; seeds not documented",
    stats: "By default the mean reward over tasks, with a missing one counted as 0, which `metric.py` can change; intervals not documented",
    online: "Not documented",
    regrade: "A changed verifier regrades the recorded artifacts without starting the agent's environment",
  },
  {
    id: "hal",
    tasks: "The benchmark provides tasks and a grading program by convention",
    graders: "The benchmark's own grading program; judge models and human grading not documented",
    repeats: "Not documented",
    stats: "Not documented",
    online: "Not documented",
    regrade: "Not documented",
  },
  {
    id: "agentcompass",
    tasks: "The benchmark reads its raw data into a uniform task specification, with an `evaluate` function",
    graders: "The `evaluate` function (code); judge models and agent judges; human grading not documented",
    repeats: "`execution.attempts` sets k, and gives `avg@k`, `pass@k`, and `all@k`; seeds not documented",
    stats: "Mean weighted by sample or by category; intervals not documented",
    online: "Not documented",
    regrade: "`agentcompass summary` recomputes the summary from existing per-task results without running the grading again; regrading with a changed grader not documented",
  },
  {
    id: "langsmith",
    tasks: "Examples in a dataset, where every change makes a new version; an experiment calls your own application",
    graders: "Human, code, judge model, pairwise comparison; annotation queues",
    repeats: "`num_repetitions` repeats each example and shows the mean and standard deviation; seeds not documented",
    stats: "Mean and standard deviation; intervals not documented",
    online: "Online evaluators: grade a single run or a whole conversation, with a sampling rate that can be set",
    regrade: "Pass the experiment's name or ID to `evaluate()` in place of the application under test; the new evaluators run on the transcripts the original experiment recorded, without running the application again (Python SDK only)",
  },
  {
    id: "langfuse",
    tasks: "A versioned dataset, which the SDK passes item by item to a task function you write",
    graders: "Judge models, annotation queues, scores you compute and write through the API",
    repeats: "Not documented",
    stats: "Run-level evaluators compute the summary themselves (for example mean accuracy); intervals not documented",
    online: "Online evaluation rules: grade a single operation or a whole trace, with an adjustable sampling rate",
    regrade: "Batch evaluation: select past operations or traces and hand them to a judge model evaluator to grade afterward",
  },
];

// In the order of NOT_LISTED.
export const NOT_LISTED_EN: { names: string; why: string }[] = [
  { names: "Agent harnesses such as Claude Code, Codex CLI, OpenHands, OpenClaw, SWE-agent, mini-swe-agent, Agentless, SeeAct, and Browser-Use, and agent products such as Manus and Coze", why: "Systems under test, not evaluation tools" },
  { names: "Inference providers such as OpenRouter, Together AI, and Amazon Bedrock, and inference engines such as SGLang and vLLM", why: "Part of the system under test ([@sec-system-config-items], [@sec-architecture-hosted])" },
  { names: "Injection detectors such as ProtectAI's classifier, LakeraGuard, PromptGuard, and PIGuard", why: "Defenses that are evaluated, not evaluation tools ([@sec-red-teaming-safeguards])" },
  { names: "Arenas and leaderboards such as Chatbot Arena, Copilot Arena, and Agent Arena, and task sets such as LIBERO and RoboCasa", why: "Benchmarks, see [@sec-app-benchmarks]" },
  { names: "FlagEval-Robo of the Beijing Academy of Artificial Intelligence", why: "The article that announced it describes an evaluation system and two leaderboards, one in simulation and one on real robots, and does not say whether readers can run their own tasks with it ([@sec-architecture-gaps]); as a benchmark, see [@sec-app-benchmarks]" },
  { names: "WebJudge and other judge models that come with a benchmark", why: "Part of the benchmark's grading, see [@sec-web-real] and [@sec-app-benchmarks]" },
  { names: "GitHub Actions", why: "A general continuous integration platform; the text mentions only that GitHub built its own evaluation pipeline with it ([@sec-development-tiers])" },
  { names: "Prolific and other recruitment platforms", why: "Channels for recruiting participants and raters, not evaluation software ([@sec-no-ground-truth-progress])" },
  { names: "The China Academy of Information and Communications Technology, SuperCLUE, and other evaluation organizations", why: "Evaluation organizations, see [@sec-app-regulation]" },
  { names: "QEMU, Cloud Hypervisor", why: "Appear only as the comparison in the measurements of Firecracker ([@sec-environments-isolation])" },
  { names: "The sandboxing guide of the UK AI Security Institute", why: "A guide to choosing an isolation level, not a tool ([@sec-execution-isolation])" },
];

/** Every pair of a Chinese string and its English, for the generator's check. */
export const pairs = (tools: Tool[]): [string, string, string | undefined][] => [
  ...tools.flatMap((t): [string, string, string | undefined][] => [
    [t.id, t.name, nameEn(t)],
    [t.id, t.label ?? "", labelEn(t) ?? ""],
    [t.id, t.licence, licenceEn(t)],
    [t.id, t.status, statusEn(t)],
    [t.id, t.page?.label ?? "", pageEn(t) ?? ""],
    [t.id, t.usage ?? "", usageEn(t) ?? ""],
    [t.id, t.role.zh, t.role.en],
    [t.id, t.what.zh, t.what.en],
    [t.id, t.maintainer.zh, t.maintainer.en],
  ]),
  ...FUNCTIONS.flatMap((f, i) => (Object.keys(f) as (keyof FunctionRow)[]).map((k): [string, string, string | undefined] => [`FUNCTIONS ${f.id}`, f[k], FUNCTIONS_EN[i]?.[k]])),
  ...NOT_LISTED.flatMap((n, i): [string, string, string | undefined][] => [
    ["NOT_LISTED", n.names, NOT_LISTED_EN[i]?.names], ["NOT_LISTED", n.why, NOT_LISTED_EN[i]?.why],
  ]),
];
