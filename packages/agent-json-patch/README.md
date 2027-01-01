# agent-json-patch

**Let an AI agent edit your JSON, and save only the changes you allow.**

[![npm version](https://img.shields.io/npm/v/agent-json-patch)](https://www.npmjs.com/package/agent-json-patch) [![license](https://img.shields.io/npm/l/agent-json-patch)](LICENSE)

- **The right item:** The model finds items by their ID, not by a position that can change.
- **Only what you allow:** Everything is forbidden until you grant read or write access to a path.
- **All or nothing:** If one change is wrong, nothing is saved, and the model gets the reason.
- **Your own rules:** A validator of your choice checks the new data first.
- **Undo included:** Every applied patch returns a patch that reverses it.

[Install](#install) · [Quick start](#quick-start) · [Guide](#guide) · [API](#api) · [TypeScript](#typescript) · [Results with real models](#results-with-real-models) · [Limitations](#limitations)

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gururaj1512/agent-json-patch/main/docs/images/problem-dark.svg">
<img src="https://raw.githubusercontent.com/gururaj1512/agent-json-patch/main/docs/images/problem-light.svg" alt="A customer writes: remove the milk and make it 12 eggs. With a plain JSON Patch, the customer gets 12 rice. With agent-json-patch, the customer gets 12 eggs." width="900">
</picture>

A [JSON Patch](https://www.rfc-editor.org/rfc/rfc6902) is a short list of changes, so a model doesn't have to write your whole JSON again. But a patch can be valid and still be wrong. It can change the wrong item, as in the picture, or a field that the model should never touch. This package checks every change before you save it.

In our [test with four small models](#results-with-real-models), it was correct in 88 of 96 runs, and a plain JSON Patch in 37 of 96.

## Install

```sh
npm install agent-json-patch
```

It needs Node.js 22 or later, and works with both `require` and `import`.

## Quick start

### 1. Say what the model may do

```js
const { createView, formatErrors, safeApply } = require( 'agent-json-patch' );

const state = {
    'cart': {
        'items': [
            {
                'id': 'milk',
                'qty': 1
            },
            {
                'id': 'bread',
                'qty': 2
            },
            {
                'id': 'eggs',
                'qty': 6
            }
        ]
    },
    'user': {
        'role': 'customer'
    }
};
const policy = {
    'read': [ '/cart/**' ],
    'write': [ '/cart/items/**' ],

    // Each item has its unique ID in the field `id`:
    'arrayKeys': {
        '/cart/items': 'id'
    }
};
```

### 2. Show the model its view

The view has only what the model may read, with IDs instead of positions. Send it to the model as JSON:

```js
const view = createView( state, policy );

console.log( view );
/* =>
    {
        'cart': {
            'items': {
                'milk': {
                    'id': 'milk',
                    'qty': 1
                },
                'bread': {
                    'id': 'bread',
                    'qty': 2
                },
                'eggs': {
                    'id': 'eggs',
                    'qty': 6
                }
            }
        }
    }
*/
```

### 3. Apply the patch of the model

The customer writes "Remove the milk and make it 12 eggs", and the model replies with this patch:

```js
const patch = [
    {
        'op': 'remove',
        'path': '/cart/items/milk'
    },
    {
        'op': 'replace',
        'path': '/cart/items/eggs/qty',
        'value': 12
    }
];
const result = safeApply( state, patch, policy );

console.log( result.ok );
// => true

console.log( result.state.cart.items );
/* =>
    [
        {
            'id': 'bread',
            'qty': 2
        },
        {
            'id': 'eggs',
            'qty': 12
        }
    ]
*/
```

The items are a normal array again, and your old `state` is unchanged. Save `result.state` only if `result.ok` is `true`.

### 4. Tell the model what was wrong

If one operation is not allowed, nothing is applied:

```js
const badPatch = [
    {
        'op': 'replace',
        'path': '/cart/items/eggs/qty',
        'value': 12
    },
    {
        'op': 'replace',
        'path': '/user/role',
        'value': 'admin'
    }
];
const rejected = safeApply( state, badPatch, policy );

console.log( rejected.ok );
// => false

console.log( formatErrors( rejected.errors ) );
// => Operation 1 (/user/role): you may not write to this path. Allowed: /cart/items/**
```

Send this text back, so that the model can [try again](#let-the-model-try-again). Operations count from 0, so this is the second one.

## Guide

The examples below continue the quick start.

### Permissions

`read` and `write` are lists of paths. Anything that isn't listed is denied. A path is a [JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901), with two wildcards:

| Pattern | Matches |
| --- | --- |
| `/cart/total` | This path, and everything below it |
| `/cart/items/*/qty` | `qty` of every item. `*` stands for one part of the path |
| `/cart/**` | Everything below `/cart`, but not `/cart` itself. `**` is only allowed at the end |

The model can use all six operations of JSON Patch. Each one needs its own permissions:

| Operation | Needs |
| --- | --- |
| `add`, `replace`, `remove` | Write on `path` |
| `copy` | Read on `from`, write on `path` |
| `move` | Read and write on `from`, write on `path` |
| `test` | Read on `path` |

Three cases need some care:

- **Items with hidden fields:** Replacing an item removes the fields that the model couldn't see. Grant write on single fields, such as `/cart/items/*/qty`, instead of the whole item.
- **Replacing a whole list:** `add`, `replace`, `copy` and `move` also need read on `path` if an [ID-based list](#lists-with-ids) can be at or below it. Otherwise, the model could delete items it can't see.
- **One position of a normal array:** With a path such as `/notes/0`, the model can replace items of that array, but not add or remove them. Otherwise, the hidden `/notes/1` could move to position 0. To allow it, use `/notes/*`, or give the items IDs.

### Lists with IDs

`arrayKeys` names the field that holds the unique ID of each item. The model then uses the ID in the path, also for a new item:

```js
const moreItems = [
    // Continue only if there are still 6 eggs:
    {
        'op': 'test',
        'path': '/cart/items/eggs/qty',
        'value': 6
    },
    {
        'op': 'add',
        'path': '/cart/items/rice',
        'value': {
            'id': 'rice',
            'qty': 1
        }
    }
];
const added = safeApply( state, moreItems, policy );

console.log( added.state.cart.items[ 3 ] );
/* =>
    {
        'id': 'rice',
        'qty': 1
    }
*/
```

Use `*` for lists inside other items:

```js
const shop = {
    'orders': [
        {
            'id': 'o1',
            'items': [
                {
                    'sku': 'milk',
                    'qty': 1
                }
            ]
        }
    ]
};

// Orders have their ID in `id`, and the items inside them in `sku`:
const arrayKeys = {
    '/orders': 'id',
    '/orders/*/items': 'sku'
};

// The model can now use the path `/orders/o1/items/milk/qty`.
```

These rules keep items from being mixed up:

| Case | What happens |
| --- | --- |
| Adding an item | The ID must be the same in the path and in the value. An ID that already exists is rejected |
| Changing an ID | Not allowed, not even from `10` to `"10"`. Remove the item and add a new one |
| Replacing the whole list | Needs its own grant, as `/cart/items/**` covers only what is inside. The model sends an object, as in the view. Existing items keep their order, and new ones go to the end |
| Number IDs | Allowed, and compared as text. So `10` and `"10"` in one list are duplicates |
| An empty text, `__proto__`, `constructor` or `prototype` as ID | Counts as a missing ID |

### Your own rules

`validate` is your own function. It gets the new state, and returns a list of problems. An empty list means that everything is fine:

```js
function validate( next ) {
    const problems = [];
    next.cart.items.forEach( function checkItem( item, index ) {
        if ( !Number.isInteger( item.qty ) ) {
            problems.push({
                'path': '/cart/items/' + index + '/qty',
                'message': 'must be a whole number'
            });
        }
    });
    return problems;
}

const wrongValue = [
    {
        'op': 'replace',
        'path': '/cart/items/eggs/qty',
        'value': 'lots'
    }
];
const invalid = safeApply( state, wrongValue, {
    ...policy,
    'validate': validate
});

console.log( formatErrors( invalid.errors ) );
// => /cart/items/eggs/qty: must be a whole number
```

Your function reports position 2, and the model reads `eggs`, because it only knows IDs.

- **It gets a full copy,** with lists as normal arrays. Changes to this copy, such as filled-in defaults, are not saved.
- **Your `message` always reaches the model,** so don't put hidden values in it. If the model may neither read nor write the path of a problem, the path is left out.
- **It must return the list directly.** Asynchronous validators are not supported.

With [Zod](https://zod.dev), turn each issue into a problem:

```js
// Field names may contain `~` or `/`, which JSON Pointer escapes:
function toSegment( key ) {
    return '/' + String( key ).replace( /~/g, '~0' ).replace( /\//g, '~1' );
}

function toProblem( issue ) {
    return {
        'path': issue.path.map( toSegment ).join( '' ),
        'message': issue.message
    };
}

// `StateSchema` is a Zod schema:
function validateWithZod( next ) {
    const check = StateSchema.safeParse( next );
    return ( check.success ) ? [] : check.error.issues.map( toProblem );
}
```

### Let the model try again

First, tell the model how to answer. This prompt is from our [test with real models](#results-with-real-models). Use paths from your own data in its example:

```text
Reply with a JSON Patch (RFC 6902), and nothing else. It is an array of operations, such as:
[{"op":"replace","path":"/order/items/pasta/qty","value":4},{"op":"remove","path":"/order/items/apples"}]
Each item is at the path of its ID.
Add an item with "op":"add" and its new ID in the path.
If nothing should change, reply with [].
```

Then send the errors back until the patch works, but not forever:

```js
async function editWithAgent( request ) {
    let feedback = '';

    for ( let attempt = 0; attempt < 3; attempt++ ) {
        // Load the state on every attempt, because it may have changed:
        const { state, version } = await load();
        const view = createView( state, policy );

        // `askModel` is your model call:
        const patch = await askModel( view, request, feedback );

        const latest = await load();
        const result = safeApply( latest.state, patch, {
            ...policy,
            'baseVersion': version,
            'currentVersion': latest.version
        });

        if ( result.ok ) {
            return result;
        }
        feedback = formatErrors( result.errors );
    }
    throw new Error( 'The agent could not produce a valid patch.' );
}
```

### Version check

If other people or agents can change the same state, pass the version that the model saw, and the version you have now:

```js
const late = safeApply( state, patch, {
    ...policy,
    'baseVersion': 12,
    'currentVersion': 13
});

console.log( late.errors[ 0 ].code );
// => STALE_VERSION
```

You store and increase the version number. This finds conflicts, but doesn't merge them. Pass both versions or neither. An undefined version throws, so that a typo can't switch the check off.

### Undo

`result.undo` is a normal JSON Patch with real positions. Apply it with [`atomic-json-patch`](https://www.npmjs.com/package/atomic-json-patch), or any other RFC 6902 library:

```js
const { apply } = require( 'atomic-json-patch' );

console.log( result.undo );
/* =>
    [
        {
            'op': 'replace',
            'path': '/cart/items/1/qty',
            'value': 6
        },
        {
            'op': 'add',
            'path': '/cart/items/0',
            'value': {
                'id': 'milk',
                'qty': 1
            }
        }
    ]
*/

const undone = apply( result.state, result.undo );

console.log( undone.document.cart.items[ 0 ].id );
// => milk
```

It works only on the exact state that `safeApply` returned. If the state has changed since then, the undo patch may be wrong.

## API

| When | Function | You get |
| --- | --- | --- |
| Before the model call | [`createView( state, options )`](#createview-state-options-) | The JSON that the model may see |
| After the model replies | [`safeApply( state, patch, options )`](#safeapply-state-patch-options-) | The new state and an undo patch, or errors |
| If the patch failed | [`formatErrors( errors )`](#formaterrors-errors-) | Text to send back to the model |

### `createView( state, options )`

| Argument | Meaning |
| --- | --- |
| `state` | Your JSON, with lists as normal arrays |
| `options` | The [options](#options). Only `read` and `arrayKeys` are used here |

**Returns** a copy of `state` with only the readable paths. Lists in `arrayKeys` become objects with the IDs as keys.

- In other arrays, a hidden item becomes `null`, so that the remaining positions stay correct.
- If only some fields of an item are readable, the model still sees its ID, because it is the key.
- If nothing is readable, the view is `null`.

### `safeApply( state, patch, options )`

| Argument | Meaning |
| --- | --- |
| `state` | Your JSON, not the view |
| `patch` | An array of operations from the model. If you have text, use `JSON.parse` first |
| `options` | The [options](#options) |

**Returns** an object. Check `ok` first, because the other fields depend on it:

| Field | When | Meaning |
| --- | --- | --- |
| `ok` | Always | `true` if the patch was applied |
| `state` | `ok` is `true` | The new state, with lists as normal arrays |
| `undo` | `ok` is `true` | A patch that reverses the change |
| `errors` | `ok` is `false` | An array of [errors](#errors) |

Your `state` is never changed. The new state shares its unchanged parts with it, so don't edit either one in place.

### `formatErrors( errors )`

| Argument | Meaning |
| --- | --- |
| `errors` | The `errors` array from `safeApply` |

**Returns** a text with one line for each error. An error about the whole state has `whole state` instead of a path. Line breaks inside a path or message are written as `\n`, so each error stays on its own line.

### Options

| Option | Type | Meaning |
| --- | --- | --- |
| `read` | `string[]` | [Paths](#permissions) the model may read. Default: none |
| `write` | `string[]` | [Paths](#permissions) the model may change. Default: none |
| `arrayKeys` | `Record<string, string>` | The path of each [list with IDs](#lists-with-ids), and the field that holds the ID. `*` stands for one part of the path |
| `validate` | `(next) => Problem[]` | [Your own rules](#your-own-rules) for the new state |
| `baseVersion`, `currentVersion` | `number` | Reject the patch if they [differ](#version-check). Pass both or neither |
| `maxCopiedValues` | `number` | How many JSON values all `copy` operations of one patch may add together. Default: `10000`. Use `0` to forbid `copy` |

The copy limit protects your server, because repeated copies can double a value each time. Every object, array, text, number, boolean and `null` counts as one, so `{ 'id': 'eggs', 'qty': 6 }` counts as 3.

### Errors

Each error has these fields:

| Field | Meaning |
| --- | --- |
| `code` | One of the codes below |
| `operation` | Position of the failed operation, from 0, or `null` if the error isn't about one operation |
| `path` | The path that failed, with IDs as the model wrote them, or `null` if there is none |
| `message` | A short reason. It never includes values from your state, except text that your own validator returns |

| Code | Meaning |
| --- | --- |
| `INVALID_PATCH` | Not a valid RFC 6902 patch |
| `WRITE_DENIED` | Tried to change a path it may not write |
| `READ_DENIED` | Tried to use a path it may not read |
| `NOT_FOUND` | The path or item ID does not exist |
| `INVALID_ID` | An ID is missing, duplicated or doesn't match its path |
| `TEST_FAILED` | A `test` operation did not match |
| `LIMIT_EXCEEDED` | The patch copies more than `maxCopiedValues` |
| `VALIDATION_FAILED` | Your validator reported a problem |
| `STALE_VERSION` | The state changed after the model read it |

`safeApply` stops at the first bad operation, so you get one error for it. Your validator can report several problems, and each one gives an error.

### When it throws

A bad patch never throws. `createView` and `safeApply` throw only for mistakes that the model can't fix:

| Where | Mistake |
| --- | --- |
| `state` | An item has a missing or duplicate ID |
| `state` | It contains something that isn't JSON, such as a `Date` or `NaN`, or is more than 1,000 levels deep |
| `read`, `write`, `arrayKeys` | A path is not a valid pattern |
| `arrayKeys` | Two paths can match the same list, but name different ID fields |
| `baseVersion`, `currentVersion` | Only one is passed, or one of them is not a number |
| `maxCopiedValues` | It is not a nonnegative integer |
| `validate` | It is not a function, throws an error, or returns something other than a list of problems |

## TypeScript

Types are included.

- **The patch can have any type,** because it comes from a model, and `safeApply` checks it. To let TypeScript check a patch you write yourself, declare it as `Patch`.
- **Check or cast the view and the new state.** Their type is `unknown`, as a patch can change the shape of the state.
- **Declare shared options as `Options`.** TypeScript then reports a wrong option name, or only one of the two versions.

```typescript
import { formatErrors, safeApply } from 'agent-json-patch';
import type { Options, Problem } from 'agent-json-patch';

interface Chart {
    title: string;
}

function validate( next: Chart ): Array<Problem> {
    if ( typeof next.title === 'string' ) {
        return [];
    }
    return [
        {
            'path': '/title',
            'message': 'must be text'
        }
    ];
}

const chart: Chart = {
    'title': 'Chart'
};
const options: Options = {
    'read': [ '/title' ],
    'write': [ '/title' ],
    'validate': validate
};

// The text which the model returned:
const reply = '[ { "op": "replace", "path": "/title", "value": "Sales chart" } ]';

const result = safeApply( chart, JSON.parse( reply ), options );

if ( result.ok ) {
    const newChart = result.state as Chart;
} else {
    const feedback = formatErrors( result.errors );
}
```

## Results with real models

Four open models edited the same grocery order, each with 24 customer requests and in three ways. That makes 96 runs for each way:

| Way | Correct | Nothing changed | Wrong change saved | Forbidden change saved | Tokens written |
| --- | --- | --- | --- | --- | --- |
| Write everything again | 77 of 96 | 3 | 2 | 14 | 279 |
| Plain JSON Patch | 37 of 96 | 9 | 43 | 7 | 35 |
| **`agent-json-patch`** | 88 of 96 | 5 | 3 | 0 | 38 |

<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gururaj1512/agent-json-patch/main/docs/images/results-dark.svg">
<img src="https://raw.githubusercontent.com/gururaj1512/agent-json-patch/main/docs/images/results-light.svg" alt="Bar chart of the outcome of every run, for each model and each way to edit the order. The table above has the totals." width="900">
</picture>

All three ways had the same rules in the prompt, the same validator and three attempts. The last column is the median for one request.

**Read the numbers with care.** The models are small, with about 3 to 8 billion parameters. It is one order with 12 items, and each request ran once. Larger models may make fewer mistakes.

You can [open every recorded run](https://gururaj1512.github.io/agent-json-patch/), or read [how we tested, and how to try your own model](https://github.com/gururaj1512/agent-json-patch/blob/main/demo/README.md).

## Performance

Each change replaces the quantity of one item, which is found by its ID. These are rounded times on Node.js 22, from `npm run benchmark`:

| Changes | Items in the list | `createView` | `safeApply` |
| --- | --- | --- | --- |
| 1 | 10 | 0.01 ms | 0.01 ms |
| 1 | 1,000 | 1 ms | 1 ms |
| 100 | 1,000 | 1 ms | 8 ms |
| 1 | 10,000 | 11 ms | 8 ms |

`safeApply` checks the whole state on every call, so the time grows with the size of your state.

## Limitations

- **It can't judge intent.** If the customer asks for 12 eggs and the model writes 21, the patch passes, unless your validator rejects it.
- **It enforces the permissions you write,** including mistakes in them. It doesn't replace authentication or access control on your server.
- **Lists need unique IDs** to use `arrayKeys`. Other arrays still use positions.
- **Items can't be sorted.** New items are added to the end of an ID-based list.
- **Some field names can't be edited.** Paths and patch values that use `__proto__`, `constructor` or `prototype` as a key are rejected.
- **IDs that look like numbers,** such as `"10"`, may appear in a different order in the view, because JavaScript sorts such keys. Your stored list is not affected.

If you only apply patches that you trust, [`atomic-json-patch`](https://www.npmjs.com/package/atomic-json-patch) is enough. The [design decisions](https://github.com/gururaj1512/agent-json-patch/blob/main/docs/decisions.md) explain why the rules are as they are.

## License

[MIT](LICENSE)
