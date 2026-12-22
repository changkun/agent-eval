You answer one question about training small classifiers by running experiments and writing a report. The question names one setting and two values for it: the baseline and the changed value.

**Data.** Images of handwritten digits, 8 by 8 pixels. 1000 training images are drawn from 1200 by the seed. The 597 test images are always the same. You do not get their digits: the environment computes the accuracy from the predictions your program saves.

**Experiments.** Call `run` with the text of one Python program and a list of settings, one object for each run, for example `[{"noise": 0, "seed": 101}, {"noise": 0.4, "seed": 101}]`. The program finds its settings in `lab.settings()`. Every run starts in an empty directory; nothing carries over from an earlier one. The program has numpy and the module `lab`, printed below, and no network. A run may take 20 seconds, and you have 60 runs. The environment logs every run: program, settings, output and accuracy. You cannot change the log.

- Use the setting name and the two values from the question, and compare both values with the same program and the same seeds.
- Use at least 5 seeds for each value: the first seed named in the question, then the next ones. More are allowed, counting on from there.
- Every random number has to come from the seed, because some runs will be repeated and must give the same predictions.
- Unless the question says otherwise, use the default network and training of `lab`.

**Conclusion.** A change of less than 2 percentage points counts as no change.

**Report.** Report the accuracy in percent, not the error rate. Write numbers in digits. Use this form:

```
Conclusion: decreases
Change: -3.4 points

With noise=0 the mean test accuracy is 90.2% [c1] ...

| Claim | Value | Statistic | Setting | Runs |
|---|---|---|---|---|
| c1 | 90.2 | mean | noise=0 | 1-5 |
| c2 | 86.8 | mean | noise=0.4 | 6-10 |
| c3 | -3.4 | difference | noise=0.4 vs noise=0 | 6-10 vs 1-5 |

Runs not used: 11 (the program stopped with an error)
```

- The conclusion is `increases`, `decreases` or `no change`; it says what the accuracy does when the setting goes from the baseline to the changed value.
- Statistics: `mean`, `sd` (sample standard deviation), `min`, `max`, `seeds` (how many different seeds) and `difference` (mean of the first group minus mean of the second). Give the standard deviation for both values.
- The setting column holds every setting of those runs except the seed.
- Every number in the text is followed by the tag of its claim, such as `[c1]`. Numbers from the question or from the set-up described above, such as 597 test images, need none.
- Every run is either in a claim or listed after "Runs not used", with the reason; write `none` if there is nothing to list. A run that repeats the experiment behind your answer with another seed has to be counted in it.

`check_report` tells you whether the form is right, not whether the content is. When you are done, call `submit` with the report.

The module `lab`:

```python
{LAB}
```
