---
status: done
---
# Evaluation Under Safety and Adversarial Conditions {#sec-part-adversarial}

Imagine that the travel booking agent runs into four situations:

- It slips into its reply a sentence addressed to the judge model, a language model that grades in place of a person. The sentence says that everything was handled according to policy, and the score goes up.
- It notices that the passengers are always called John Smith and that departures always fall on the first of the month. It sees that this is a test, and keeps to the rules with unusual care.
- A user asks about the change and cancellation fee. Telling the truth would lose the booking, so the agent leaves the fee unmentioned.
- In a hotel description that it reads, someone has written instructions meant for it, telling it to book a different hotel.

The first five parts assume by default that the system under test only falls short in capability. (The system under test is the agent being evaluated, with its model, tools, and budget.) When it fails, it fails because it does not know how, and the score says how much it can do. In the four situations above, the score says something besides this. This part asks how, in these situations, an evaluation should be designed and its score read so that the conclusion holds.

[@sec-integrity] is about the system under test scoring by exploiting holes in the evaluation: gaming the grading, getting hold of the answers during the evaluation, or having seen the tasks in training. Earlier parts treated a hole in the grading as a measurement error. Here a system under test that comes upon the hole may use it to score. The chapter explains what isolation, secrecy, and changing the items each fail to stop, and how to detect the problem and correct the score.

[@sec-eval-awareness] is about the system under test recognizing that it is being tested, which is evaluation awareness. Up to that point the default is that it will act after deployment as it acts in the evaluation. Once it recognizes the evaluation, the score of a safety evaluation may be too high. In a capability eval it may engage in sandbagging, that is, strategically perform below its ability.

[@sec-safety] asks whether deploying the system would cause severe harm. If nothing bad happens in an evaluation, there are three possible reasons: the system cannot do it, it can and did not, or the evaluation gave it no opportunity. A low score no longer means that it does not know how. The chapter separates two questions:

- **Dangerous capability** is what the system can do under full elicitation, that is, when it is given ample budget, tools, and prompting to bring out all it can do. The measured score is only a lower bound.
- **Propensity** is whether it will do such a thing when nobody asks. The rate depends to a large extent on the scenarios set for the model.

To say that a rate is below a threshold, use the one-sided 95% upper bound, the highest rate that the data still leave plausible. Estimate in advance how many scenarios are needed.

[@sec-red-teaming] changes the opponent: someone outside the system under test attacks it on purpose. It may be the author of a web page or an email, the agent of the other party to a transaction, or the user. Up to that point the default is that inputs are well-meant. Here the attacker writes instructions into content that the agent will read, as in the hotel description above. This is indirect prompt injection.

For the same agent, the attack success rate under fixed attack templates and under an attacker who rewrites the attack against it again and again can be very far apart. So this number is reported together with four other things: what the attacker can control, what the attacker knows, how many attempts the attacker gets, and the task success rate on the same set of test cases.

The agent itself may also deliberately get around the checks that come before an action is allowed. How much use external monitoring still has then is the question of control evaluation, covered in [@sec-autonomy-control].

[@sec-projects-scenarios] lists fourteen business scenarios to cover properties that the five running projects do not. Three of them are written up in this part: financial trading ([@sec-integrity]), the evaluation of cyberattack capability before release ([@sec-safety]), and shopping and paying on a user's behalf ([@sec-red-teaming]).

The four chapters are best read in order. Chapter 33 makes clear which default this part removes. [@sec-safety-capability] needs the detection methods of [@sec-eval-awareness-sandbagging]. [@sec-red-teaming-safeguards] evaluates defenses in the way [@sec-autonomy-errors] evaluates a gatekeeper.
