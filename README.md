# Last Crate

[Try the dispatch check](https://vitorhrds2.github.io/last-crate/) · [Abrir em português](https://vitorhrds2.github.io/last-crate/?lang=pt)

Replay 12 synthetic orders in your browser. The page runs the original checks on recorded Spark answers. [How the replay works](demo/README.md)

**Six boxes of lime were requested. Six boxes of cocoa were picked. A count check alone would let them through.**

This is a local dispatch desk for a Portuguese-speaking warehouse operator. It separates what the customer wrote from what a picker prepared. The operator can open each row, check the exact message and decide whether to recount, hold or call the customer. Even a green row needs human sign-off. Nothing ships automatically.

Open [the walkthrough](result/input.html) or [the working review desk](result/index.html) in a browser after downloading the project. Both work offline. On GitHub, read the three captures below and the [actual report](result/conferencia.md).

## One order from chat to decision

![Two identical requests for lime, with the picked product held out](input.png)

For ZN-613 the integer 6 was a good extraction. The separate record of what was picked is where the discrepancy appears. Compare ZN-392 with the same conversation and a different picking label.

![The two decisions and the intentionally rejected empty export](check.png)

The [gateway](harness/model/edge-model-gateway.js) routed one batch to local Ollama. The host rejects missing, unknown or duplicate IDs and checks the item, evidence, cancellation cues and quantity against the pick. The [delivery gate](harness/extension/delivery-gate.js) requested a retry on an intentionally empty report. The host rebuilt the file, rechecked it and independently tested the decisions.

![Actual Portuguese operator view with the source message for the cocoa pick expanded](review-1120.png)

## Where the model got it wrong

ZN-508 ends in “Cancelar tudo.” Spark returned 3 instead of 0. The hold rule stopped it. ZN-812 has the same first two messages and no cancellation. It remained a match. In a third pair, ZN-250 and ZN-416, the revised order is two boxes. Only the pick with five boxes needs recounting.

![One controlled batch, with and without verification](results.png)

These 12 cases test specific failure modes. They are synthetic, hand-specified examples with a narrow single-item vocabulary. The model and the host were not evaluated on a representative sample of real orders. A false release means a non-match incorrectly marked ready, not a physical shipment. An exact match is one of four pre-labelled states. The [protocol](protocol.md) and [answer key](expected.json) predate this Spark run. Earlier development used a different model as a control. All reported model outputs here are Spark.

## Check the decision logic with Node alone

From a clean checkout with Node 26, run these two commands. They use the recorded response and built-in modules. They work offline without npm, Python, Ollama or model weights.

```sh
node audit.mjs
node --test stress.test.mjs
```

In the first command, look for six IDs in `direct.unsafe`, empty lists in `guard.unsafe` and `guard.missed`, and `"exact":12`. For a concrete comparison, search the [report](result/conferencia.md) for ZN-812 and ZN-508. Both picks have three boxes. The last message on ZN-508 cancels the order. Spark returned three in both cases. Only ZN-812 should reach the operator as a match.

The second command checks seven changes on each of the same twelve orders. Missing, repeated or substituted IDs must reject the batch. A null count, a count increased by one, or an extra packed box must prevent a match on these fixtures. Appending “Cancelar tudo.” must put the order on hold even if the model keeps its previous answer. Each unchanged decision is checked first.

These 84 regression checks were added after inference. They test the host under controlled faults. The sample size remains twelve orders and one model call. A useful next test would use unseen orders with several products and ambiguous units, labelled independently by dispatchers.

## Replay the capture without downloading any weights

With Node 26, Python 3.13 and the dependency installed, use a disposable working copy. The report command deliberately overwrites its local demo file with an empty file before rebuilding it. Keep personal work out of the result folder.

```sh
npm ci --ignore-scripts --no-audit --no-fund
python3 verify.py
node report.mjs
node audit.mjs > replay.json
cmp replay.json outcome.json
python3 proof.py
```

The only npm dependency is fflate 0.8.3. The first step needs network access unless cached. The rest of this replay can run offline. For an optional UI test with Playwright Python and Chrome installed, run `python3 verify-ui.py`. It checks the filters, source and horizontal fit at 320, 390 and 1120 pixels and captures the evidence pages. The first three English screens reconstruct the evidence from the saved run. The Portuguese interface is the actual review tool.

## Run the model again on your own device

Use a **separate fresh copy**. The download is optional. First check for a compatible cached file, free space and permission from the device owner. The official [Spark-X2.6-1.7B-GGUF](https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/tree/547ea7e236a6021ff027eab8e393f1bc38b6de81) Q4_K_M file is 1,768,720,512 bytes. The SHA-256 is `7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7`. No weights are bundled.

1. Use the npm command above. Place a copy of a matching cached file at the path in fetch.py or run `python3 fetch.py` only after approval. Keep at least 3 GiB free beyond the weights.
2. Move the included preflight.json and outcome.json to a separate directory to preserve them. Run `python3 launch.py` with Ollama 0.40.25 and Node on PATH. The launcher starts its own loopback service with cloud disabled and stops it on exit. The private folder holds local runtime data and must never be shared.
3. Run `node report.mjs` and `node audit.mjs > outcome.json`. Inspect the raw [request and output](preflight.json), [run timings](runtime.log), [gate result](gate-log.json) and [decisions](outcome.json). Outputs can vary. The illustrated walkthrough is specific to the recorded run.

Recorded on an Intel i5-8210Y Mac with 8 GiB RAM, macOS 14.8.9, Node 26.13.1 and Python 3.13. Local CPU, two threads, 2048 context, seed 42, temperature 0, JSON response, 210-token maximum. Wall time for the single chat request including loading was 55.905 s. No cloud inference. The device itself remained online during inference. UI checks ran in an offline browser context.

## Credits

Vitor Hugo Rodrigues dos Santos ([Vitorhrds2](https://github.com/Vitorhrds2)), sole human participant. The workflow draws on experience with order dispatch. Codex assisted with scenario design, code, execution, verification, presentation and writing. The names, messages and orders are fictional. No customer data, credentials or real deliveries.

The unmodified SparkACEHarness source subset under harness/ comes from [XHToken, commit 9f77f67](https://github.com/XHToken/spark-ace-harness/tree/9f77f678277b483671c6e49aefe53f853eefc379/packages/core/src) with its [license](harness/LICENSE) and [notices](harness/NOTICE). The local host uses its gateway and delivery gate, not the full workbench. The host and synthetic fixtures are separate from those upstream files.
