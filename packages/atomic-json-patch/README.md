# atomic-json-patch

**Apply a JSON Patch completely or not at all, and get a patch that undoes it.**

A small [JSON Patch (RFC 6902)](https://www.rfc-editor.org/rfc/rfc6902) library for JavaScript and TypeScript.

- **All or nothing:** If one operation fails, nothing is applied.
- **Undo included:** Every applied patch returns a patch that reverses it.
- **Safe for your data:** Your document and patch are never changed.
- **Clear errors:** A failed patch returns a code, a position, a path and a message.
- **Small:** It has no dependencies.

[Install](#install) · [Quick start](#quick-start) · [API](#api) · [TypeScript](#typescript) · [Good to know](#good-to-know) · [RFC rules](#rfc-rules) · [Alternatives](#alternatives)

## Install

```sh
npm install atomic-json-patch
```

It needs Node.js 22 or later, and works with both `require` and `import`.

## Quick start

### Apply a patch

```js
const { apply } = require( 'atomic-json-patch' );

const document = {
    'title': 'Chart',
    'tags': [ 'draft', 'sales' ]
};
const patch = [
    {
        'op': 'replace',
        'path': '/title',
        'value': 'Sales chart'
    },
    {
        'op': 'remove',
        'path': '/tags/0'
    }
];
const result = apply( document, patch );

console.log( result.document );
/* =>
    {
        'title': 'Sales chart',
        'tags': [ 'sales' ]
    }
*/
```

### Undo it

The result has a patch that reverses the change:

```js
console.log( result.undo );
/* =>
    [
        {
            'op': 'add',
            'path': '/tags/0',
            'value': 'draft'
        },
        {
            'op': 'replace',
            'path': '/title',
            'value': 'Chart'
        }
    ]
*/
```

Apply it to the new document to go back:

```js
const undone = apply( result.document, result.undo );

console.log( undone.document );
/* =>
    {
        'title': 'Chart',
        'tags': [ 'draft', 'sales' ]
    }
*/
```

### Handle a failed patch

If any operation fails, nothing is applied, and the result says why:

```js
const badPatch = [
    {
        'op': 'replace',
        'path': '/title',
        'value': 'Sales chart'
    },
    {
        'op': 'remove',
        'path': '/author'
    }
];
const failed = apply( document, badPatch );

console.log( failed );
/* =>
    {
        'ok': false,
        'errors': [
            {
                'code': 'NOT_FOUND',
                'operation': 1,
                'path': '/author',
                'message': 'path does not exist'
            }
        ]
    }
*/
```

## API

| Function | What it does |
| --- | --- |
| `apply( document, patch )` | Applies a patch, and returns the new document and an undo patch |
| `getValue( document, pointer )` | Returns the value at a path |
| `parsePointer( pointer )` | Splits a path into its parts |
| `formatPointer( tokens )` | Joins the parts of a path |

### `apply( document, patch )`

| Argument | Meaning |
| --- | --- |
| `document` | Any JSON value |
| `patch` | An array of [operations](#operations) |

The whole patch is checked first. Then the operations run in order. The result always has `ok`, which is `true` if the patch was applied.

**On success:**

| Field | Meaning |
| --- | --- |
| `document` | The new document |
| `undo` | A patch that reverses the change |

**On failure:**

| Field | Meaning |
| --- | --- |
| `errors` | An array with the first error |
| `errors[ 0 ].code` | One of the [error codes](#error-codes) |
| `errors[ 0 ].operation` | Position of the failed operation, from 0, or `null` if the patch is not an array |
| `errors[ 0 ].path` | The `path` or `from` that failed, or `null` if there is none |
| `errors[ 0 ].message` | A short reason, without values from your document or patch |

`apply` throws only if `document` itself is not a JSON value, such as `undefined`. The error is a [`PatchError`](#patcherror).

### Operations

| `op` | Other fields | What it does |
| --- | --- | --- |
| `add` | `path`, `value` | Inserts into an array, or sets a property, even if it already exists |
| `remove` | `path` | Removes a value |
| `replace` | `path`, `value` | Replaces a value that exists |
| `move` | `from`, `path` | Removes the value at `from`, then adds it at `path` |
| `copy` | `from`, `path` | Adds the value at `from` to `path` as well |
| `test` | `path`, `value` | Fails the patch if the values are not equal |

### Paths

`path` and `from` are [JSON Pointers (RFC 6901)](https://www.rfc-editor.org/rfc/rfc6901):

| Path | Refers to |
| --- | --- |
| `''` | The whole document |
| `/tags` | The property `tags` |
| `/tags/0` | The first item of `tags` |
| `/tags/-` | The position after the last item, for adding |
| `/a~1b` | The property `a/b`, as `~1` stands for `/` |
| `/a~0b` | The property `a~b`, as `~0` stands for `~` |

### Error codes

| Code | Meaning |
| --- | --- |
| `INVALID_PATCH` | The patch is malformed, uses a forbidden key in a path, moves a value into itself, or removes the whole document |
| `INVALID_POINTER` | A path is not a valid JSON Pointer, or has a forbidden key in `getValue` |
| `NOT_FOUND` | The path does not exist, or an array position is out of range |
| `TEST_FAILED` | A `test` operation did not match |
| `INVALID_DOCUMENT` | The document is not a JSON value. This error is always thrown |

### `getValue( document, pointer )`

Returns the value at a path:

```js
const { getValue } = require( 'atomic-json-patch' );

const cart = {
    'items': [ 'milk', 'eggs' ]
};
const item = getValue( cart, '/items/1' );
// returns 'eggs'
```

It returns the value itself, not a copy. If the path does not exist, it throws a [`PatchError`](#patcherror) instead of returning `undefined`.

### `parsePointer( pointer )`

Splits a path into its parts, and decodes `~1` and `~0`:

```js
const { parsePointer } = require( 'atomic-json-patch' );

const tokens = parsePointer( '/a~1b/0' );
// returns [ 'a/b', '0' ]
```

It checks only the syntax, so it accepts keys that `apply` and `getValue` reject, such as `/__proto__`.

### `formatPointer( tokens )`

Joins the parts again, and encodes `/` and `~`:

```js
const { formatPointer } = require( 'atomic-json-patch' );

const pointer = formatPointer( [ 'a/b', '0' ] );
// returns '/a~1b/0'
```

### `PatchError`

`getValue`, `parsePointer` and `formatPointer` throw a `PatchError`. It has the same `code`, `path` and `message` fields as a returned error:

```js
try {
    parsePointer( 'tags/0' );
} catch ( error ) {
    console.log( error.name );
    // => PatchError

    console.log( error.code );
    // => INVALID_POINTER

    console.log( error.path );
    // => tags/0

    console.log( error.message );
    // => pointer must be empty or start with `/`
}
```

## TypeScript

Types are included.

- **Declare a patch as `Patch`,** because TypeScript otherwise sees `op` as any string.
- **Check or cast the new document.** Its type is `unknown`, as a patch can change its shape.

```typescript
import { apply } from 'atomic-json-patch';
import type { Patch } from 'atomic-json-patch';

interface Chart {
    title: string;
}

const chart: Chart = {
    'title': 'Chart'
};
const patch: Patch = [
    {
        'op': 'replace',
        'path': '/title',
        'value': 'Sales chart'
    }
];
const result = apply( chart, patch );

if ( result.ok ) {
    const newChart = result.document as Chart;
}
```

## Good to know

### Sharing

- The new document and the undo patch share values with your document, so don't edit any of them in place.
- Frozen documents work, and patch values are copied.
- If a patch is empty or only has `test` operations, you get the same document back.

### Undo

- It works only on the exact document that `apply` returned.
- It restores the values, but the order of keys may differ.
- It can fail if the patch removed a value that `apply` rejects in a patch, as listed below.

### Values that are not JSON

- A property that is `undefined` counts as absent.
- Patch values are rejected if they contain `NaN`, a `Date`, a function or an `undefined` array item, or are more than 1,000 levels deep.

### Untrusted and large patches

- Limit untrusted patches yourself. A few `copy` operations can make a document, or its undo patch, huge.
- Thousands of changes to one large array or object are slow, because every change copies the arrays and objects along its path.

## RFC rules

Every rule of RFC 6901 and RFC 6902 that can be checked on parsed JSON has a test. These are the differences:

| Case | What happens |
| --- | --- |
| `__proto__`, `constructor` or `prototype` in a path | Rejected for safety. Inside values, they are kept as plain data |
| Removing the whole document | Rejected, but the path `''` can be replaced |
| Patch values more than 1,000 levels deep | Rejected |
| Duplicate keys in JSON text | Can't be detected, because `JSON.parse` keeps only the last one |
| URI fragments, such as `#/a` | Not supported |

## Alternatives

| Package | Choose it if you want |
| --- | --- |
| [`agent-json-patch`](https://www.npmjs.com/package/agent-json-patch) | To let an AI agent edit JSON, with permissions, stable array IDs and validation |
| [`fast-json-patch`](https://www.npmjs.com/package/fast-json-patch) or [`rfc6902`](https://www.npmjs.com/package/rfc6902) | To create a patch from two documents |
| [`immutable-json-patch`](https://www.npmjs.com/package/immutable-json-patch) | Another library that keeps your document unchanged and creates undo patches |

## License

[MIT](LICENSE)
