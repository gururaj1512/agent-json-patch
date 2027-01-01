# Design decisions

This page explains why `atomic-json-patch` and `agent-json-patch` work the way they do. It is for anyone who wants to change the code, or who ran into a rule and wonders why it is there.

You don't need to know the code to follow it. Each decision starts with the problem, then says what we chose. At the end, most of them have one or two of these lines:

- **We also considered:** the other options, and why we left them.
- **What it costs:** the downside we accepted.

## Contents

- [Start here: one order, three problems](#start-here-one-order-three-problems)
- [Short answers](#short-answers)
- [The project](#the-project)
- [`atomic-json-patch`](#atomic-json-patch)
- [`agent-json-patch`](#agent-json-patch)
- [How we test it](#how-we-test-it)

## Start here: one order, three problems

Almost every decision goes back to one small story. A shop stores an order as JSON, with a list of items and a discount:

| Position | ID | Quantity |
| --- | --- | --- |
| 0 | `milk` | 1 |
| 1 | `bread` | 2 |
| 2 | `eggs` | 6 |
| 3 | `rice` | 1 |

A customer writes: "Remove the milk and make it 12 eggs." An AI model turns this into a JSON Patch, which is a short list of changes. Three things can go wrong:

1. **Only half of it is saved.** The milk is gone, but the second change fails. Now the order is neither the old one nor the new one.
2. **The wrong item changes.** The model says "set position 2 to 12". But the milk is already gone, every item has moved up, and position 2 is now the rice.
3. **Something forbidden changes.** The model also sets the discount to 50, because the customer asked nicely.

`atomic-json-patch` solves the first problem, and `agent-json-patch` solves the other two.

These words come up again and again:

| Word | Meaning |
| --- | --- |
| **State** or **document** | Your JSON data, such as the order |
| **Patch** | A list of operations, such as `replace` or `remove`, as described in [RFC 6902](https://www.rfc-editor.org/rfc/rfc6902) |
| **Path** | The place of a value, such as `/items/2/qty`, as described in [RFC 6901](https://www.rfc-editor.org/rfc/rfc6901) |
| **View** | The part of the state that the model gets to see |
| **ID-based list** | A list whose items are found by ID, such as `/items/eggs/qty`, and not by position |
| **Undo patch** | A patch that reverses a change |

## Short answers

| Question | Short answer |
| --- | --- |
| Why not use an existing JSON Patch library? | [We need errors without your data in them, and an undo patch](#we-wrote-our-own-patch-engine) |
| Why are there two packages? | [Not everyone who uses JSON Patch has an AI model](#two-packages-in-one-repository) |
| Why are there so few dependencies? | [One small helper would have installed 139 packages](#almost-no-dependencies) |
| Why must I not change the result? | [It shares its unchanged parts with your document](#the-new-document-shares-what-didnt-change) |
| Why are huge patches slow? | [We chose simple code over speed](#simple-code-before-speed-for-huge-patches) |
| Why does the model see objects instead of lists? | [An ID still points to the same item after a change, and a position doesn't](#items-are-found-by-id-not-by-position) |
| Why does replacing a list need read permission? | [Otherwise, hidden items could disappear without anyone noticing](#replacing-a-whole-list-needs-read-permission-too) |
| Why does a bad patch return an error, but a bad state throws? | [The model can fix its patch, but not your data](#what-comes-back-as-an-error-and-what-throws) |
| Does it help with real models? | [We tested it with four, and recorded every answer](#we-tried-it-with-real-models) |

## The project

### Two packages in one repository

Applying a patch safely is useful for everybody. Permissions and item IDs only matter if an AI model writes the patch. So `atomic-json-patch` applies patches, and `agent-json-patch` adds the protection on top. Both live in one repository, connected with [npm workspaces](https://docs.npmjs.com/cli/v12/using-npm/workspaces/), so we can change and test them together.

- **We also considered:** One package for everything, split later if needed. And a third package for paths (JSON Pointer), but nothing else needs that code yet.

### We wrote our own patch engine

There are good libraries already, such as `fast-json-patch` and `rfc6902`. We still wrote our own, for three reasons:

- **Errors go back to the model.** So we need error codes and fixed messages, never a message that may contain private data.
- **Every change needs an undo patch.**
- **We want to decide every detail** where the RFC leaves room.

The code is written from scratch. We follow the code style of [stdlib](https://github.com/stdlib-js/stdlib), but copied nothing from it.

- **We also considered:** Waiting until stdlib publishes its own JSON Patch packages.
- **What it costs:** We have to test every rule of the RFC ourselves. [Here is how we do it](#every-rule-of-the-rfcs-has-a-test).

### Almost no dependencies

`atomic-json-patch` has no dependencies, and `agent-json-patch` has only `atomic-json-patch`. We planned to use small helpers from stdlib, until we measured what they install (30 December 2026):

| Helper | Packages installed | Size |
| --- | --- | --- |
| `@stdlib/assert-deep-equal` | 139 | 14 MB |
| `@stdlib/assert-is-plain-object` | 27 | 2.5 MB |
| `@stdlib/assert-is-string` | 13 | 1.3 MB |
| `@stdlib/string-format` | 3 | 316 KB |

They also answer slightly different questions. For example, stdlib says that an object with its own `constructor` field is not a plain object, but for us it is ordinary JSON.

- **What it costs:** We maintain our own copy, comparison and object check. One small file, `is_object.js`, exists in both packages, because sharing it would make it part of the public API.

### The licence is MIT

MIT is short and widely known, and `fast-json-patch` and `rfc6902` use it too.

- **We also considered:** Apache-2.0, as stdlib uses. It covers patents explicitly, but it is much longer, and everyone who shares a changed version has to mark the changed files.

## atomic-json-patch

### A patch is applied completely or not at all

`apply` works in two steps. First it checks that every operation is well formed. Then it runs them one by one, each on the result of the one before. If one fails, you get the error, and nothing else happens. Your document was never touched, so there is nothing to repair.

Inside, each of the six operations is a small function of its own. It returns a new document and the steps to undo the change. That makes every operation easy to test and to explain, and `move` and `copy` can reuse `add` and `remove`.

- **We also considered:** Checking and running each operation in one loop. That is shorter, but a patch with a typo in its last operation could then complain about something else first.

### Every patch returns its undo patch

Undo sounds easy: to undo an `add`, remove the value again. But `add` on a field that already exists overwrites it, so its undo must put the old value back. There are more traps like this, so `apply` takes care of them and returns an undo patch every time.

- **Undo uses real positions.** If you add an item with `/tags/-` (the end of the list), the undo removes `/tags/2`, for example.
- **Undoing a `move` takes two operations,** because RFC 6902 describes `move` as a `remove` and an `add` (section 4.4). Moving the value back in one step would fail if it replaced its own parent.
- **You get the same values back, but maybe in another key order.** For JSON, the order of keys has no meaning.
- **We also considered:** Building the undo patch in `agent-json-patch`. But undo is useful without an AI model too.
- **What it costs:** Undo can fail if the part you removed wasn't valid JSON in the first place, such as a `Date`, or was more than 1,000 levels deep.

### The new document shares what didn't change

If you change the title of a large document, only the title is new. Everything else is the same object as before. Your app can therefore use `===` to see what changed, and even a patch with many copies stays cheap.

- **We also considered:** Copying the whole document on every call. On a document of 0.86 MB, this took about 2 ms instead of 0.01 ms. That is not a disaster, but it would also hide which parts changed.
- **What it costs:** You must not change the result in place, because your old document would change too. And `apply` doesn't search your whole document for values that aren't JSON.

Values from the patch are copied, so the result never shares anything with the patch. If nothing changes, you get the same document object back.

### Simple code before speed for huge patches

Every operation copies the lists and objects along its path, even if an earlier operation already did. We also built a faster version which copies each path only once. Both were measured on Node.js 22:

| Patch | Simple version (chosen) | Faster version |
| --- | --- | --- |
| 1 change, 10 items | 0.002 ms | 0.002 ms |
| 1,000 changes, 1,000 items | 2.4 ms | 1.3 ms |
| 1,000 new properties | 138 ms | 1.4 ms |
| 10,000 new items | 186 ms | 12 ms |
| 50,000 new items | 8.8 s | 0.06 s |

For normal patches, you won't notice a difference. The faster version has to remember what it already copied, and forget it again before every `copy` and `move`. Our first attempt missed that and damaged a document, which the random tests caught. We fixed it, but decided that simple code is worth more here. We can still switch later, because the API would stay the same.

- **What it costs:** Patches with thousands of changes to one large list or object are slow.

### Every error says what went wrong

An early version returned `null` if something failed. That is short, but you can't see the reason. Now every function inside the package throws one kind of error, `PatchError`, with a code, a path and a message.

`apply` catches it and returns it as `{ ok: false, errors }`, because a bad patch is nothing unusual. It throws only if the document itself is not JSON, such as `undefined`, because that is a mistake in the calling code. A bug in our own code is thrown too, and never reported as a bad patch.

- **Messages are fixed texts.** They never contain values from your document or your patch.
- **`PatchError` is not exported.** Check `error.code`, not `instanceof`.

### Three names are forbidden in paths, but not in values

With `__proto__`, `constructor` or `prototype` in a path, an attacker could try to change the objects that JavaScript itself uses. So we reject them in every path.

Inside a value, they are harmless, and we keep them as ordinary data. Rejecting them there would even break undo: if your document has `{ car: { constructor: 'Ferrari' } }` and you remove the car, the undo patch must be able to add that value again.

- **What it costs:** You can't edit a field with one of these names directly. `agent-json-patch` is stricter and also rejects them as keys inside the values that a model writes.

### Where we are stricter than the RFCs

We follow RFC 6901 and RFC 6902, except for these cases:

| Case | What we do | Why |
| --- | --- | --- |
| Removing the whole document | Reject it | The RFC doesn't say what would be left. [Erratum 4787](https://www.rfc-editor.org/errata/eid4787) suggests forbidding it, and waits for a new version of the RFC |
| A patch value with more than 1,000 levels | Reject it | With 20,000 levels, `fast-json-patch` and `rfc6902` threw a stack overflow error. JSON parsers may have such a limit too ([RFC 8259](https://www.rfc-editor.org/rfc/rfc8259), section 9) |
| The three names above | Reject them in paths | Safety |
| Paths written as `#/a` | Not supported | RFC 6902 doesn't use them |
| The same key twice in one object | Can't be noticed | `JSON.parse` keeps only the last one |

### `getValue` is part of the package

Reading one value is the main use of a path, and other libraries offer it too. `getValue` returns the value itself and not a copy, because copying a large value would be slow. If the path doesn't exist, it throws, so a typo doesn't turn into an `undefined` somewhere else in your code.

### Smaller rules

| Rule | Why |
| --- | --- |
| `/tags/01` is not found, and neither is `/tags/-` unless you add something there | RFC 6901, section 4 |
| A property that is `undefined` counts as absent | `JSON.stringify` does the same |
| A patch value with `NaN`, a `Date`, a function or an `undefined` list item is rejected | `JSON.stringify` would turn some of them into `null` or text without a warning |
| Unknown fields in an operation are ignored | RFC 6902, section 4 |
| `path` in an error is the path that failed. For `move` and `copy`, this can be `from` | It points to the place you have to fix |
| `parsePointer` accepts `/__proto__` | It only checks how a path is written |
| Replacing a value with an equal one counts as a change | Comparing large values would take time |

## agent-json-patch

<picture>
<source media="(prefers-color-scheme: dark)" srcset="images/flow-dark.svg">
<img src="images/flow-light.svg" alt="Your data goes through createView to the model. The model writes a patch. safeApply checks it and returns the new data with an undo patch, or errors which go back to the model." width="900">
</picture>

### Items are found by ID, not by position

This is the heart of the package. Remember the rice: positions move as soon as an item is removed, and a model easily gets that wrong. So the model never sees positions in an ID-based list. It sees an object, and writes `/items/eggs/qty` instead of `/items/2/qty`.

Your own data stays a normal list. You only say which field holds the ID, with `arrayKeys`. The package translates each ID into a position, one operation at a time, and looks it up again every time. Lists inside other items work too, with a path such as `/orders/*/items`.

- **We also considered:** Remembering the positions between operations. That is faster, but an old position could point to the wrong item, which is the very problem we want to solve. Finding one item among 10,000 took about 1.3 ms.
- **What it costs:** Your items need unique IDs. Without them, a list keeps its positions.

### An ID belongs to one item, and doesn't change

A mix-up between items is the worst mistake this package could make, so the rules for IDs are strict:

| Rule | Why |
| --- | --- |
| The ID in the path must be the same as the ID in the value | Otherwise, it isn't clear which item is meant |
| Adding an item with an existing ID is rejected | For the model, it looks like a field that `add` may overwrite. In your list, the old item would be lost. If that is the goal, there is `replace` |
| An existing ID can't change, not even from `10` to `"10"` | A check with `===` in your code would fail |
| `10` and `"10"` in one list count as duplicates | Both have the same path |
| An empty text, `__proto__`, `constructor` and `prototype` are not valid IDs | An empty ID is nearly always a mistake, and the three names are forbidden in paths |
| All IDs of a list are checked before one is used | If two items share an ID, we can't know which one is meant |
| `/items/0` only works if an item has the ID `0` | Positions are not accepted in an ID-based list |

### A whole list can be replaced

The model sees the whole list in its view, so it should be able to write to it as well. It sends an object, just as it sees one, and the package turns it into a list again. Items that were already there keep their order, and new items go to the end.

We don't use the order in the model's object for existing items, because JavaScript moves keys such as `"10"` to the front.

- **We also considered:** Forbidding it in the first version. But then the model would see paths that it can't use.
- **What it costs:** More rules. A list that the model sends as a real list, with square brackets, is rejected. And `test` on a whole list ignores the order of the items.

### Replacing a whole list needs read permission too

Imagine a model that may write to the list, but can't see one of its items. It replaces the list with what it knows, and the hidden item is gone. Nobody would notice. That is why adding or replacing something that can hold an ID-based list needs read permission as well.

This depends on the path and not on the value. Replacing `/cart` with an empty object contains no list, but it would delete the hidden items too.

- **We also considered:** Asking only for write permission, which is easier to explain.
- **The exception:** `remove` on a whole list needs only write permission, because removing everything is clearly what you allowed.

### Everything is forbidden until you allow it

If you don't list a path in `read` or `write`, the model can't use it. We check `path`, and also `from`. Otherwise, a model could copy a private value into a field that it can see.

Patterns are kept simple on purpose. `*` stands for one part of a path, and `**` is allowed only at the end. Something like `/cart/**/qty` would allow fields at any depth, which is hard to predict.

- **Permissions come before everything else.** A forbidden path always gives the same error, whether it exists or not.
- **The error lists what is allowed,** so that the model can correct itself. It shows your patterns, but never your data.
- **We also considered:** Turning patterns into regular expressions. They are harder to explain, and a key that contains a `/` could be read wrongly.
- **What it costs:** With write permission only, a model can find out whether an ID exists, because it gets "not found" or "already exists". Without these messages, it couldn't fix its patch.

### If you allow one position, the list can't shift

Suppose the model may read `/notes/0`, and `/notes/1` is private. If it could remove the first note, the private one would move to position 0, and the model could read it. So as soon as a permission names one position, the model can't add or remove items in that list. It can still replace them.

- **We also considered:** Forbidding positions in permissions, or only warning about it in the documentation.
- **What it costs:** Adding at the end is refused too, although nothing shifts. One simple rule is easier to remember.

### The view is built from nothing

`createView` starts with an empty result and adds what the model may read. The other way is to copy everything and delete what is private. But if we ever make a mistake, our way shows too little, and the other way shows too much.

- **In a normal list, a hidden item becomes `null`,** so that the other positions stay correct.
- **Objects above a readable path are shown even if they are empty.** With read permission for `/user/name` and no name yet, the model sees an empty `user`, and knows where the name belongs.
- **The IDs of a list are visible** if any part of its items is readable, because they are the keys in the view.
- **If nothing is readable, the view is `null`.**

### Copies are limited

Copying a document into itself doubles it. A patch with only 22 small copies grew an almost empty state to 31 MB, and a few more would fill the memory of your server. So all copies of one patch together may add 10,000 values. You can change this with `maxCopiedValues`.

- **We also considered:** A fixed limit, or an option in `atomic-json-patch`. But only patches from a model are untrusted by nature.
- **Why values and not bytes:** Counting can stop early, and it doesn't have to turn the value into text first.

### Your validator gets a copy, and the model gets its own paths

Your validator works with normal lists, so it may complain about `/cart/items/1/qty`. The model doesn't know positions, so we translate this to `/cart/items/eggs/qty` before it goes back.

The validator gets a full copy of the new state. In a test with Ajv, the option `useDefaults` added a missing field, and changed the caller's data as well, because both shared the same object. With a copy, this can't happen.

- **A hidden path stays hidden.** If the model can neither read nor write the path of a problem, the error has no path. Otherwise, `/users/ana/email` would reveal that there is a user called `ana`.
- **The validator runs only if every operation worked.**
- **What it costs:** Copying takes time for large states, and changes made by the validator are not saved.

### The version check can't be switched off by a typo

If someone else may change the state while the model is thinking, you pass two version numbers: the one that the model saw, and the current one. If they differ, the patch is rejected.

The danger is a small mistake such as `latest.verison`. It gives `undefined`, and a friendly library would then skip the check. We throw instead. For the same reason, versions must be numbers: some databases return `'12'` as text, and that never equals `12`.

### What comes back as an error, and what throws

The question is always: who can fix it?

| Who can fix it | Example | What happens |
| --- | --- | --- |
| The model | It wrote to a forbidden path | `safeApply` returns `{ ok: false, errors }` |
| You | Two items in your state have the same ID | It throws |
| Us | There is a bug in the package | It throws |

Your state is checked first, on every call, also the parts that the model can't see. If both the state and the patch are wrong, you learn about the state. A bad patch can't hide a problem in your data.

### Errors are written for the model

`formatErrors` writes one line for each error, such as `/cart/items/eggs/qty: must be a whole number`.

- **Line breaks become `\n`.** An ID or a message could contain a line break, and the text after it would look like a new instruction to the model.
- **Error codes are left out.** The message already says what is wrong, and codes are for your code.
- **Operations count from 0,** like positions in JSON Patch. "Operation 1" is the second one.

### Safety before speed

`safeApply` is slower than plain `apply`, because it checks the whole state on every call and reads the IDs of a list again for every operation. With 1,000 items and 100 changes, it takes about 8 ms. A model usually needs seconds to answer, so we accept that. The [README](../packages/agent-json-patch/README.md#performance) has all numbers.

### In TypeScript, the patch can be anything

The type of `patch` is `unknown`. It comes from a model, so nobody knows its shape until `safeApply` has checked it.

- **We also considered:** Asking for a `Patch`, as `apply` does. You would then have to write `as Patch`, which claims that the patch is valid before anything has checked it.
- **What it costs:** TypeScript finds mistakes in a patch that you write by hand only if you declare it as `Patch`.

### Smaller rules

| Rule | Why |
| --- | --- |
| The state must be JSON. A `Date`, `NaN` or more than 1,000 levels throw | Changing them silently would be worse |
| The whole state can't be removed | Nothing would be left to save |
| `move` is a `remove` and then an `add` | RFC 6902, section 4.4. The target must also be checked between the two steps |
| Moving a value to its own path changes nothing | Otherwise, an item would move to the end of its list |
| An item can move to another list if its ID is free there | IDs only have to be unique within one list |
| Replacing an item removes the fields that the model left out | RFC 6902, section 4.3 |
| `copy` and `move` can't make the state deeper than 1,000 levels | `createView` would reject the new state |
| A text or number where a list belongs is stored as it is | Your validator can reject it |
| Two patterns in `arrayKeys` that can match the same list, but name different ID fields, throw on the first call | Otherwise, a model that adds such a list could make your code fail later |
| A validator that returns something else than a list of problems throws | Reading `true` or a promise as "valid" would skip the check |
| An empty patch is fine, and returns the same state | There is nothing to reject |
| The validator's copy is made with `JSON.stringify` and `JSON.parse` | `structuredClone` is as fast, but a value used in two places would still be shared, and could change in both |
| The package exports one plain object | `import { createView }` works with this form. It failed in Node.js 22 when we added the functions with `Object.defineProperty` |

## How we test it

### Every rule of the RFCs has a test

`test/test.rfc.js` goes through RFC 6901 and RFC 6902 rule by rule. On top of that, we run the [community test suite](https://www.npmjs.com/package/json-patch-test-suite) with 91 cases, and a test with random patches, which checks that undo always leads back to the start. These tools are only used for development, and never installed with the packages.

### The examples in the READMEs run as tests

Documentation gets old quietly. So the tests run every JavaScript example in the README files, and compare the results with the comments next to them. The TypeScript examples are compiled. Every function in `lib/` has a short description with an example, and `npm test` runs those too.

- **We also considered:** Copying the examples into tests by hand. The two versions would drift apart sooner or later.
- **What it costs:** A test can't tell whether a description is good. That still needs a human.

### Few tools, and small ones

`tape` runs the tests, `typescript` checks the types, and `eslint` checks the formatting, also of the code in the READMEs. The benchmark is a small script of our own, because `@stdlib/bench` would have installed 439 MB.

### We tried it with real models

We wanted to know if all this helps, and not only believe it. So four open models edited the same grocery order in three ways: writing the whole JSON again, with a plain JSON Patch, and with `agent-json-patch`. All three ways had the same rules, the same validator and three attempts. We wrote the 24 requests before the first run, and the prompt for the plain patch even warns that positions move.

The [main README](../README.md#what-happened-with-real-models) shows the results, and [demo/README.md](../demo/README.md) describes the method and its limits. Every answer is recorded. A test replays them, and fails if a number in the documentation is wrong.

- **We also considered:** Large models behind an API key. They may do better, but they change over time and cost money. Anyone can download the same open models and repeat the test.
- **What it costs:** These are small models and only one kind of data. Your numbers can be different.
