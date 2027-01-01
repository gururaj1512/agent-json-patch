# The shop assistant demo

An AI assistant changes the order of a customer in an online shop. The order is JSON, and there are three ways to let a model edit it:

| Way | What the model reads | What the model writes | How the change is saved |
| --- | --- | --- | --- |
| **Write everything again** | The whole JSON | The whole new JSON | As it is |
| **Plain JSON Patch** | The whole JSON | A JSON Patch with positions | With [`atomic-json-patch`](../packages/atomic-json-patch) |
| **`agent-json-patch`** | Only what it may see, with IDs | A JSON Patch with IDs | With [`agent-json-patch`](../packages/agent-json-patch) |

## Try your own model

You need Node.js 22 or later, and a model server with the chat API of OpenAI, such as [Ollama](https://ollama.com), LM Studio or llama.cpp. For example, with Ollama:

```sh
npm install
ollama pull ministral-3:3b
MODEL=ministral-3:3b npm run demo -- "Remove the milk and make it 12 eggs."
```

It prints the answers of the model, every rejected patch with its reason, and the new order. For another server, set `BASE_URL`, and `API_KEY` if it needs one. A model that thinks before it answers can reach the limit of 2,000 tokens, so turn its reasoning off.

To run the whole experiment with a model, which saves the answers in `demo/results`:

```sh
MODEL=ministral-3:3b node demo/run.js "My model"
```

## How the experiment was made

- **Requests:** 24 in [`requests.json`](requests.json): 8 with one change, 10 with several changes, and 6 which ask for something that is not allowed. They were written before the first run, and none was changed or left out afterwards.
- **Same conditions:** All three ways get the same rules in the prompt, the same [validator](order.js), and up to three attempts. After a rejected answer, the model gets the reason.
- **Help for the plain patch:** Its prompt also says that later items move up when an item is removed.
- **Models:** the 4-bit versions of the models below, which run on a normal computer. They ran with llama.cpp on a CPU, with temperature 0 and with reasoning turned off. Each request was sent once.
- **One change to a prompt:** After the first model, Gemma 4, we added "on one line" to the prompt for writing everything again, so that extra line breaks don't make this way look more expensive. We then repeated these 24 runs of Gemma 4. All other models got the new prompt from the start.
- **Model sizes:** We started with Ministral 3 8B, stopped it early because it was too slow on our CPU, and used the 3B version instead. For the same reason, we took the 3B version of Granite 4.2.
- **Length:** An answer can have at most 2,000 tokens, because a small model sometimes repeats itself without an end. We added this limit during the test, when it happened with Granite 4.2. All earlier answers were shorter.

| Model | File |
| --- | --- |
| Gemma 4 E4B | [`gemma-4-E4B_q4_0-it.gguf`](https://huggingface.co/google/gemma-4-E4B-it-qat-q4_0-gguf) |
| Ministral 3 3B | [`Ministral-3-3B-Instruct-2512-Q4_K_M.gguf`](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-GGUF) |
| Qwen3 8B | [`Qwen3-8B-Q4_K_M.gguf`](https://huggingface.co/Qwen/Qwen3-8B-GGUF) |
| Granite 4.2 3B | [`granite-4.2-3b-Q4_K_M.gguf`](https://huggingface.co/ibm-granite/granite-4.2-3b-GGUF) |

Each run has one of four outcomes:

| Outcome | Meaning |
| --- | --- |
| Correct | The order is exactly as it should be. If a request is not allowed, that means unchanged |
| Nothing changed | The order should have changed, but it is the same as before |
| Wrong change saved | The order is different from what the customer asked for |
| Forbidden change saved | Something changed which the assistant may not change, such as the discount |

## What it doesn't show

- **These are small models,** with about 3 to 8 billion parameters. We have not tested larger ones, which may make fewer mistakes.
- **It is one order with 12 items.** Other data, other prompts or a second run can give other numbers.
- **The requests were written by us,** to cover the kinds of changes a shop gets. They are not a sample of real customers.

## Files

| File | What it does |
| --- | --- |
| `index.js` | Lets a model edit the order from the terminal |
| `order.js`, `requests.json` | The order with its rules, and what the customers ask |
| `approaches.js` | The three ways to edit the order |
| `edit_with_model.js` | Asks a model, and sends errors back |
| `read_json.js` | Finds the JSON in an answer |
| `run.js`, `score.js` | Run the experiment, and decide the outcome of each run |
| `results/` | Every recorded answer |
| `build.js` | Writes the pictures and the live page to `docs`. Run it with `npm run demo:build` |
| `page/` | The template, styles and script of the live page. To see the page, open `docs/index.html` |
| `test.js` | Checks that answers, pictures, page and README belong together |
