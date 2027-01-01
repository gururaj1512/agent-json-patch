# agent-json-patch

**Stop AI agents from editing the wrong thing in your JSON.**

Safe [JSON Patch (RFC 6902)](https://www.rfc-editor.org/rfc/rfc6902) for AI agents and LLMs: path permissions, stable array IDs, validation and undo.

> **Status: in development.** The package is not on npm yet. This README describes the planned `0.1.0` API, which may change before release.

## The problem

Asking a model for a small patch is cheaper than asking it to rewrite a large JSON document. But a patch can be valid and still be wrong.

A user says: *"Remove milk and make eggs 12."*

```json
{
    "cart": {
        "items": [
            {
                "id": "milk",
                "qty": 1
            },
            {
                "id": "bread",
                "qty": 2
            },
            {
                "id": "eggs",
                "qty": 6
            },
            {
                "id": "rice",
                "qty": 1
            }
        ]
    },
    "user": {
        "role": "customer"
    }
}
```

The model returns:

```json
[
    {
        "op": "remove",
        "path": "/cart/items/0"
    },
    {
        "op": "replace",
        "path": "/cart/items/2/qty",
        "value": 12
    }
]
```

Removing milk moves every other item up one place, so position 2 is now **rice**. The patch applies without an error, and the user gets 12 rice.

A standard JSON Patch library also won't stop an agent from changing `/user/role`, or from setting `qty` to `"lots"`. That isn't its job. It is this package's job.

## What it does

| Risk | Protection |
| --- | --- |
| Edits the wrong array item | Items are addressed by ID, not position |
| Changes a forbidden field | Write permissions, denied by default |
| Copies private data into a visible field | Read permissions on `copy`, `move` and `test` |
| Writes an invalid value | Your validator runs before anything is saved |
| Overwrites a newer change | Optional version check |
| Makes a change you want to reverse | Every successful patch returns an undo patch |

Patches are all-or-nothing, and your original state is never mutated.

## Install

Once `0.1.0` is released:

```sh
npm install agent-json-patch
```

## Quick start

```js
const { createView, safeApply } = require( 'agent-json-patch' );

const policy = {
    'read': [ '/cart/**' ],
    'write': [ '/cart/items/**' ],

    // Each item's unique ID is in its `id` field:
    'arrayKeys': {
        '/cart/items': 'id'
    }
};

// 1. Give the model only what it may read, with IDs instead of positions:
const view = createView( state, policy );
/* returns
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
                },
                'rice': {
                    'id': 'rice',
                    'qty': 1
                }
            }
        }
    }
*/

// 2. The model replies with a patch that uses those IDs:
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

// 3. Check it, then apply it:
const result = safeApply( state, patch, policy );

if ( result.ok ) {
    save( result.state ); // eggs are 12, and rice is unchanged
}
```

## How it works

```text
your state ──> createView ──> model ──> patch
                                          │
                                      safeApply
                                          │
                                    check version
                                          │
                    for each operation, on a working copy:
              check permissions ──> IDs to positions ──> apply
                                          │
                                      validate
                                      /      \
                          new state + undo   errors for the model
```

IDs are translated one operation at a time, so earlier removals can't shift later edits onto the wrong item.

## Permissions

Paths are [JSON Pointers](https://www.rfc-editor.org/rfc/rfc6901) with two wildcards:

| Pattern | Matches |
| --- | --- |
| `/cart/total` | That exact path |
| `/cart/items/*/qty` | `qty` on any item (`*` is one segment) |
| `/cart/**` | Everything below `/cart`, but not `/cart` itself |

Anything not listed is denied. Granting a path grants the whole value at that path, including nested fields. `**` is only allowed at the end of a pattern.

| Operation | Needs |
| --- | --- |
| `add`, `replace`, `remove` | Write on `path` |
| `copy` | Read on `from`, write on `path` |
| `move` | Read and write on `from`, write on `path` |
| `test` | Read on `path` |

`add`, `replace`, `copy` and `move` also need read on `path` if an [ID-based list](#lists-with-ids) can be at or below that path. Without this, the model could overwrite the list and delete items it can't see. This only depends on `arrayKeys`, not on the value or the current state.

If an option names one position of an ordinary array, such as `/notes/0`, the model can replace items of that array but not add or remove them. Otherwise, removing `/notes/0` would move the hidden `/notes/1` to a position the model can read. To allow adding and removing items, use `/notes/*`, or give the items IDs.

Replacing a single item removes any of its fields that the model couldn't see. If items have hidden fields, grant write on the visible fields, such as `/cart/items/*/qty`, instead of the whole item.

## Lists with IDs

`arrayKeys` maps a list to the field that holds each item's unique ID. Use `*` for lists inside other items:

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

- **Adding an item:** use the new ID in the path and in the value. An ID that already exists is rejected.
- **Changing an ID:** not allowed, and neither is changing `10` to `"10"`. Remove the item and add a new one.
- **Replacing a whole list:** this needs its own grant, because `/cart/items/**` covers only what is inside `/cart/items`. Then the model sends an object keyed by ID, as it sees in the view. Existing items keep their order, and new items go at the end.
- **IDs** can be strings or numbers. They are compared as text, so `10` and `"10"` in one list count as duplicates. An empty string, `__proto__`, `constructor` and `prototype` count as a missing ID.

## Validation

Pass any function that returns a list of problems. An empty list means the state is valid. This works with Zod, Ajv or your own rules:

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
function validate( next ) {
    const check = StateSchema.safeParse( next );
    return ( check.success ) ? [] : check.error.issues.map( toProblem );
}

const result = safeApply( state, patch, {
    ...policy,
    'validate': validate
});
```

Your validator gets a full copy of the new state, with lists as normal arrays. If it reports `/cart/items/1/qty`, the model is told `/cart/items/eggs/qty`. Changes your validator makes to the copy, such as filling in defaults, are not saved.

If your validator reports a path that the model can neither read nor write, `path` is `null` in the error, because such a path could reveal a hidden ID. Your `message` always reaches the model, so don't put hidden values in it.

The validator must return its list directly. Asynchronous validators are not supported.

## Let the model fix its mistakes

Errors are written so they can go straight back to the model:

```js
const { createView, formatErrors, safeApply } = require( 'agent-json-patch' );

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

Example feedback:

```text
Operation 1 (/user/role): you may not write to this path. Allowed: /cart/items/**
```

Operations count from 0, so this is the second one.

## Undo

`result.undo` is a standard JSON Patch that reverses the change:

```js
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
```

It uses real array positions, so apply it with any RFC 6902 library to the exact state that `safeApply` returned. If the state has changed since then, the undo patch may no longer be correct.

## Version check

If people or other agents can edit the same state, pass the version the model saw and the version you have now:

```js
const result = safeApply( state, patch, {
    ...policy,
    'baseVersion': 12,
    'currentVersion': 13
});

console.log( result.errors[ 0 ].code );
// => STALE_VERSION
```

Pass both versions or neither. An undefined version throws, so that a wrong field name can't switch the check off. You store and increase the version number. This detects conflicts but does not merge them.

## API

There are three functions, and you use them in this order:

| When | Function | You pass | You get |
| --- | --- | --- | --- |
| Before the model call | [`createView( state, options )`](#createview-state-options-) | Your state and the permissions | The JSON the model may see |
| After the model replies | [`safeApply( state, patch, options )`](#safeapply-state-patch-options-) | Your state, the model's patch and the same permissions | The new state and an undo patch, or errors |
| If the patch failed | [`formatErrors( errors )`](#formaterrors-errors-) | The errors | Text to send back to the model |

The examples below all use this state and these options:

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
                'id': 'eggs',
                'qty': 6
            }
        ]
    },
    'user': {
        'role': 'customer'
    }
};
const options = {
    'read': [ '/cart/**' ],
    'write': [ '/cart/items/**' ],
    'arrayKeys': {
        '/cart/items': 'id'
    }
};
```

### Options

`createView` uses only `read` and `arrayKeys`. `safeApply` uses all of them.

| Option | Type | Description |
| --- | --- | --- |
| `read` | `string[]` | [Paths](#permissions) the agent may read. Default: none |
| `write` | `string[]` | [Paths](#permissions) the agent may change. Default: none |
| `arrayKeys` | `Record<string, string>` | [List path](#lists-with-ids) mapped to the field that holds each item's unique ID. `*` matches one segment |
| `maxCopiedValues` | `number` | How many JSON values `copy` may add in one patch. Default: `10000`. See [Copy limit](#copy-limit) |
| `validate` | `(next) => Problem[]` | [Checks the new state](#check-the-new-state) before it is returned |
| `baseVersion`, `currentVersion` | `number` | Rejects the patch if they [differ](#version-check). Pass both or neither |

#### Copy limit

Repeated `copy` operations can double a value each time, so a short patch could fill your server's memory. `safeApply` counts every object, array, string, number, boolean and `null` that `copy` adds, for the whole patch together. For example, copying `{ 'id': 'eggs', 'qty': 6 }` counts as 3.

Use `0` to forbid `copy`. Other operations are not limited, because `move` adds nothing and the values of `add` and `replace` are already in the patch.

### `createView( state, options )`

| Argument | Meaning |
| --- | --- |
| `state` | Your JSON, with lists as normal arrays |
| `options` | The [options](#options) |

**Returns** a copy of `state` with only the readable paths. Lists in `arrayKeys` become objects keyed by ID:

```js
const view = createView( state, options );

console.log( view );
/* =>
    {
        'cart': {
            'items': {
                'milk': {
                    'id': 'milk',
                    'qty': 1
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

`user` is missing, because `read` doesn't list it. In other arrays, items the model may not read become `null`, so the remaining positions stay correct. If nothing is readable, the view is `null`.

If `read` allows only some fields of an item, such as `/cart/items/*/qty`, the model still sees the item's ID, as it is the key in the view.

### `safeApply( state, patch, options )`

| Argument | Meaning |
| --- | --- |
| `state` | Your JSON, not the view |
| `patch` | An array of operations from the model. If the model returns text, use `JSON.parse` first |
| `options` | The [options](#options) |

**Returns** an object. Check `ok` first, because the other fields depend on it:

| Field | When | Meaning |
| --- | --- | --- |
| `ok` | Always | `true` if the patch was applied |
| `state` | `ok` is `true` | The new state, with lists as normal arrays |
| `undo` | `ok` is `true` | A patch that reverses the change |
| `errors` | `ok` is `false` | An array of [errors](#errors) |

#### When the patch is applied

```js
const patch = [
    // Continue only if there are still 6 eggs:
    {
        'op': 'test',
        'path': '/cart/items/eggs/qty',
        'value': 6
    },
    {
        'op': 'replace',
        'path': '/cart/items/eggs/qty',
        'value': 12
    },

    // A new item has its ID in the path and in the value:
    {
        'op': 'add',
        'path': '/cart/items/rice',
        'value': {
            'id': 'rice',
            'qty': 1
        }
    },
    {
        'op': 'remove',
        'path': '/cart/items/milk'
    }
];
const result = safeApply( state, patch, options );

console.log( result.ok );
// => true

console.log( result.state );
/* =>
    {
        'cart': {
            'items': [
                {
                    'id': 'eggs',
                    'qty': 12
                },
                {
                    'id': 'rice',
                    'qty': 1
                }
            ]
        },
        'user': {
            'role': 'customer'
        }
    }
*/
```

`copy` and `move` work too, with a `from` path. They can't turn one item into another, because an item's ID can't change.

Your `state` is never changed. The new state shares its unchanged parts with it, so don't edit either one in place.

#### When you want to go back

`result.undo` uses real positions, so apply it with `atomic-json-patch` instead of `safeApply`:

```js
const { apply } = require( 'atomic-json-patch' );

const undone = apply( result.state, result.undo );

console.log( undone.document.cart.items );
/* =>
    [
        {
            'id': 'milk',
            'qty': 1
        },
        {
            'id': 'eggs',
            'qty': 6
        }
    ]
*/
```

#### When the patch is rejected

Nothing is applied, even if only one operation is wrong:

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
const rejected = safeApply( state, badPatch, options );

console.log( rejected );
/* =>
    {
        'ok': false,
        'errors': [
            {
                'code': 'WRITE_DENIED',
                'operation': 1,
                'path': '/user/role',
                'message': 'you may not write to this path. Allowed: /cart/items/**'
            }
        ]
    }
*/
```

#### Check the new state

`validate` is your own function. It gets the new state, and returns a list of problems, each with a `path` and a `message`. An empty list means the state is valid:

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
    ...options,
    'validate': validate
});

console.log( invalid.errors );
/* =>
    [
        {
            'code': 'VALIDATION_FAILED',
            'operation': null,
            'path': '/cart/items/eggs/qty',
            'message': 'must be a whole number'
        }
    ]
*/
```

Your function reports position `1`, and the error says `eggs`, because the model only knows IDs.

### `formatErrors( errors )`

| Argument | Meaning |
| --- | --- |
| `errors` | The `errors` array from `safeApply` |

**Returns** a string with one line for each error, ready to send to the model:

```js
console.log( formatErrors( rejected.errors ) );
// => Operation 1 (/user/role): you may not write to this path. Allowed: /cart/items/**

console.log( formatErrors( invalid.errors ) );
// => /cart/items/eggs/qty: must be a whole number
```

An error about the whole state has `whole state` instead of a path. Line breaks inside a path or message are written as `\n`, so each error stays on its own line.

Messages never include values from your state, except text your own validator returns.

### Errors

| Field | Meaning |
| --- | --- |
| `code` | One of the codes below |
| `operation` | Position of the failed operation, from 0, or `null` if the error isn't about one operation |
| `path` | The path that failed, with IDs as the model wrote them, or `null` if there is none |
| `message` | A short reason the model can act on |

A bad operation gives one error, because `safeApply` stops there. Validation gives one error for each problem.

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

### When it throws

A bad patch never throws. `createView` and `safeApply` throw only for mistakes the model can't fix:

- The state has an item with a missing or duplicate ID.
- The state contains something that isn't JSON, such as a `Date` or `NaN`, or is more than 1,000 levels deep.
- Only one of `baseVersion` and `currentVersion` is passed, or one of them is not a number.
- A path in `read`, `write` or `arrayKeys` is not a valid pattern.
- `maxCopiedValues` is not a nonnegative integer.
- `validate` is not a function, throws an error, or returns something other than a list of problems.
- Two paths in `arrayKeys` can match the same list, but name different ID fields.

## TypeScript

Types are included.

- **The patch can have any type,** because it comes from a model. `safeApply` checks it. To let TypeScript check a patch you write yourself, declare it as `Patch`.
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

## When to use it

**A good fit:** AI assistants in workflow, form, page or dashboard builders; agent memory stored as JSON; and shared agent state, such as [AG-UI](https://docs.ag-ui.com/concepts/state) state updates.

**Not a good fit:** small JSON that is easy to regenerate, source code, plain text, or data that already has a safe API.

## Limitations

- **It can't judge intent.** If the user asks for 12 eggs and the model writes 21, the patch passes unless your validator rejects it.
- **It enforces the permissions you write,** including mistakes in them.
- **It is not a replacement for authentication** or server-side access control.
- **Array items need unique IDs** to use `arrayKeys`. Other arrays still use positions.
- **New items are added to the end** of ID-based arrays. Reordering is not planned for `0.1.0`.
- **Some field names can't be edited.** Paths and patch values that use `__proto__`, `constructor` or `prototype` as a key are rejected.
- **Number-like IDs** such as `"10"` may appear in a different order in the view, because JavaScript sorts those keys. The stored array is not affected.

## Roadmap

**0.1.0**

- [ ] `createView`, `safeApply` and `formatErrors`
- [ ] Path permissions, including `from` paths
- [ ] ID-based arrays, including lists inside other items
- [ ] Validation, version check and undo
- [ ] Tests against the RFC 6902 examples

**Later**

- [ ] Benchmark against plain JSON Patch using real model edits
- [ ] AG-UI example
- [ ] Reordering ID-based arrays
- [ ] Change history helpers

No performance or accuracy claims will be made here until the benchmark is published.

## Background

- [JSON Whisperer](https://arxiv.org/abs/2510.04717v1) studies LLM-written JSON Patches and why stable keys help with arrays.
- [PatchOptic](https://arxiv.org/pdf/2607.05483) studies limited views and verified read and write paths for shared agent state.

Patches are applied by [`atomic-json-patch`](../atomic-json-patch), from the same repository. If you only need to apply trusted patches, use that, or a general library such as [`fast-json-patch`](https://www.npmjs.com/package/fast-json-patch) or [`rfc6902`](https://www.npmjs.com/package/rfc6902).

## Contributing

Feedback on the API is especially useful before `0.1.0`. When reporting a problem, please include the starting state, the patch and the result you expected.

## License

MIT
