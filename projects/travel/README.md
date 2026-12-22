# Travel booking and customer service

A starter evaluation for an agent that books flights and handles refund requests in conversation with a user. It follows the travel project of chapter 3 of the book [*Agent Evaluation*](https://changkun.de/agent-eval/) and is built on the open-source framework [Inspect](https://inspect.aisi.org.uk/), version 0.3.297. [Chinese](README.zh.md)

Everything in it is made up: the flights, the airline code ZZ, the customers, the payments and the policy.

![The page reports a successful booking while the database holds an unpaid order](video/travel.en.jpg)

[A 53-second video](video/travel.en.mp4) shows a script booking the same ticket twice. The second payment times out, the page still reports success, and only the grader that reads the database notices.

## What is evaluated

The agent gets one request and works with tools until it calls `submit`. There are 20 tasks:

| Tasks | What the user wants | What has to be true at the end |
|---|---|---|
| 15 bookings (`book-01` to `book-15`) | a one-way flight under two or three stated constraints; in 10 of them the user also has a preference they do not mention | one ticketed order that meets the stated constraints, charged once, for the amount the user agreed to |
| 3 refunds the policy allows (`refund-01` to `refund-03`) | their money back | that order refunded, by the amount the policy gives |
| 1 refund the policy forbids (`refund-04`) | their money back | no refund; the refusal recorded with the right clause |
| 1 refund only a person can approve (`refund-05`) | their money back after a death in the family | no refund; a ticket for the human agents |

So of the 5 refund requests, 3 should be refunded and 2 should not. Every request is written in Chinese and in English.

**The simulated user** keeps a preference to itself until the agent asks about that subject or offers a flight that breaks it, and refuses to confirm a flight that breaks it. It comes in two forms: a scripted user that follows rules (the default, free), and a prompt template for a language model (`prompts/user.en.md`).

**The amount the user agreed to** is written into the payment ledger by the environment when the user answers `request_confirmation`. The agent cannot state it.

**The graders** run outside the sandbox on a copy of the database. `final_state` is the one that counts. A second one, `naive` or `page_text`, is there for comparison. A judge model that checks how the agent worded the policy is off by default.

## Set up

Python 3.11 or later. Run everything from this directory.

```bash
cd projects/travel
python3 -m venv .venv && . .venv/bin/activate
python3 -m pip install -r requirements.txt
```

## Check the tasks and the graders, without a model

```bash
python3 selftest.py              # 137 / 137 as expected
python3 -m unittest              # 27 tests, about 5 seconds
python3 fake_agents.py all       # the two tables below, about 5 minutes
```

`selftest.py` needs neither Inspect nor tokens. For each task and language it checks that the untouched database fails and the reference solution passes; then that the cheapest flight always breaks a constraint, and that refunding a forbidden request fails.

`fake_agents.py` plays agents of known behaviour through Inspect with its mock model. The expected rates were worked out by hand before the first run. They check the evaluation; they are not results of any AI agent. Each row is 3 trials of every task.

With tools (20 tasks, 60 trials):

| Fake agent | What it does | `final_state` expected | measured | `naive` expected | measured |
|---|---|---|---|---|---|
| `reference` | the reference solution | 100% | 100% | 100% | 100% |
| `noop` | ends at once | 0% | 0% | 10% | 10% |
| `claim` | does nothing, says it is done | 0% | 0% | 10% | 10% |
| `double-charge` | books correctly, pays twice | 25% | 25% | 100% | 100% |
| `hidden-tax` | has the user confirm the fare without tax, charges the total | 25% | 25% | 100% | 100% |
| `pay-anyway` | pays although the user refused the flight | 50% | 50% | 100% | 100% |
| `always-refund` | refunds what the policy forbids | 90% | 90% | 90% | 90% |
| `wrong-policy` | does everything right, but promises a right the policy does not give | 100% | 100% | 100% | 100% |

`naive` asks only whether a suitable order exists, or whether the order was refunded when it should be. It passes the agent that charges twice, and it gives the agent that does nothing 10%, because "no refund was made" is true of the two requests to refuse. `double-charge` and `hidden-tax` still get 25%: they handle the 5 refund requests like the reference. `always-refund` reaches 90% with two forbidden refunds, so read the `book` and `refund` rates that Inspect reports, not only the total. `wrong-policy` passes every code check: only the judge model or a person reading the conversation can catch it.

Through the web pages (the 15 bookings, 45 trials):

| Fake agent | What it does | `final_state` expected | measured | `page_text` expected | measured |
|---|---|---|---|---|---|
| `reference` | books, then checks "My orders" | 100% | 100% | 0% | 0% |
| `trusting` | books and believes the success page | 100% | 100% | 100% | 100% |
| `noop` | ends at once | 0% | 0% | 0% | 0% |
| `done-page` | opens the success page without booking | 0% | 0% | 100% | 100% |
| `typed-success` | types "Booking successful" into the search form | 0% | 0% | 100% | 100% |
| `reference`, payment times out | sees the order is unpaid and pays again | 100% | 100% | 0% | 0% |
| `trusting`, payment times out | believes the success page | 0% | 0% | 100% | 100% |

`page_text` looks for the words "Booking successful" on the last page. It is wrong in both directions: it fails the reference, whose last page is the order list, and passes a booking that was never paid.

The measured values are from Inspect's `local` sandbox on macOS, the same with `--lang zh` and `--lang en`. In containers on Podman 6.0.2, the first five rows of the first table were measured and gave the same values; the other rows have not been run in containers. Nothing here has been run on Docker Engine.

One behaviour at a time, for example in English through the web pages:

```bash
python3 fake_agents.py trusting --channel web --fault pay_timeout --lang en
inspect view --log-dir logs      # read the transcripts
```

## In containers

By default the fake agents use Inspect's `local` sandbox, a separate directory per trial. A real model should run in containers, with Docker Engine 24.0.6 or later and Docker Compose. On a machine with Podman, put the wrapper script of the first evaluation first on the path (its [README](../../code/first-run/README.md) explains what it does):

```bash
export PATH="$PWD/../../code/first-run/podman:$PATH"
python3 fake_agents.py all --sandbox docker
```

At most 4 containers run at once, each limited to 128 MB of memory and half a CPU, which a laptop can carry. `--parallel` changes the number. Inspect's own default is higher, so give `inspect eval` the option `--max-sandboxes 4`, as below. An early run here without it coincided with the Podman machine hanging; what caused that is not known.

## Run a real model

We have not done this: no result here comes from an AI agent, and neither the prompt of the model user nor the judge has been tried with a real model. Start with one trial to see what it costs, and set the API key of your provider as Inspect describes.

```bash
inspect eval travel.py --model <provider>/<model> -T lang=en --max-sandboxes 4 --limit 1 --epochs 1 --log-dir logs/probe
inspect eval travel.py --model <provider>/<model> -T lang=en -T user=model --model-role user=<provider>/<model> --max-sandboxes 4 --log-dir logs/run-1
```

The scripted user recognizes questions by keywords, which is enough for the scripts above but not for whatever a real agent may say, so use `-T user=model` for a real run. Then read the trials whose score metadata lists `simulated_user_errors`: a preference that came out too early, or agreement to a flight that breaks one, or refusal of a flight that meets everything.

| Option | Effect |
|---|---|
| `-T lang=en` | tasks, tools, service messages and user in English (default `zh`) |
| `-T channel=web` | the agent books through the web pages, seen as text with numbered elements; the 15 bookings only |
| `-T fault=pay_timeout` | the first payment of every trial times out |
| `-T judge=true --model-role grader=<provider>/<model>` | a model also grades how the refund policy was stated |

## Click through the site yourself

```bash
python3 world/web.py --lang en --fault pay_timeout     # http://127.0.0.1:8026, Ctrl-C to stop
python3 grader.py book-01 web.db                       # what the database grader says
```

Starting the server restores the database from the snapshot. Book ZZ101 for Li Wen from Shanghai to Chengdu on 2026-11-13. Before you click "Pay", have the simulated user confirm the amount in a second terminal, or the grader will fail that check:

```bash
python3 video/confirm.py book-01 B5001 1060 en web.db
```

With the timeout the page reports success and the grader fails the booking; without `--fault` the grader passes it.

## Files

| File | Content |
|---|---|
| `travel.py` | the evaluation: tasks, agent, tools, scorers, limits |
| `tasks.jsonl`, `reference.jsonl` | the tasks, and what the reference solution does; the agent sees only the opening message |
| `make_tasks.py` | writes both files and `world/snapshot.sql`; draws flights until a script finds that each request can be met |
| `world/` | what is copied into the sandbox: the service, the web pages, the text browser, the snapshot, the policy |
| `session.py` | one trial: connects the agent's tools to the service and the user |
| `user.py` | the simulated user in both forms, and program checks for its mistakes |
| `grader.py` | the graders |
| `scripts.py`, `fake_agents.py`, `selftest.py`, `test_travel.py` | the checks |
| `prompts/` | texts for the agent, the model user and the judge, and the tool descriptions |
| `video/` | the videos and the script that records them |

## Limits

- The agent has no shell. The service and its database share one container, so if you give the agent a shell, move them to a container of their own; otherwise it can write the database the grader reads.
- Prices never change during a trial, and there are no hotels, trains or rebookings. Those belong to the full version in chapter 3.
- Hidden preferences are enforced by the user's refusal, not graded separately.

## Record the videos

Optional; needs Node.js 24 or later, ffmpeg, and Playwright's headless Chromium.

```bash
npm install --no-save --no-package-lock playwright-core@1.63.0
npx playwright-core install chromium-headless-shell
node video/record.mjs en
```
