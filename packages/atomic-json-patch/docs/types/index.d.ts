/**
* Adds a value, or replaces it if the property already exists.
*/
export interface AddOperation {
	op: 'add';
	path: string;
	value: unknown;
}

/**
* Removes a value.
*/
export interface RemoveOperation {
	op: 'remove';
	path: string;
}

/**
* Replaces a value which exists.
*/
export interface ReplaceOperation {
	op: 'replace';
	path: string;
	value: unknown;
}

/**
* Moves a value from one path to another.
*/
export interface MoveOperation {
	op: 'move';
	from: string;
	path: string;
}

/**
* Copies a value from one path to another.
*/
export interface CopyOperation {
	op: 'copy';
	from: string;
	path: string;
}

/**
* Checks that a value is equal to the expected one.
*/
export interface TestOperation {
	op: 'test';
	path: string;
	value: unknown;
}

/**
* Operation of a JSON Patch.
*/
export type Operation = AddOperation | RemoveOperation | ReplaceOperation | MoveOperation | CopyOperation | TestOperation;

/**
* JSON Patch.
*/
export type Patch = ReadonlyArray<Operation>;

/**
* Error codes.
*/
export type ErrorCode = 'INVALID_DOCUMENT' | 'INVALID_PATCH' | 'INVALID_POINTER' | 'NOT_FOUND' | 'TEST_FAILED';

/**
* Error thrown by `formatPointer`, `getValue` and `parsePointer`, and by `apply` if the document is not JSON.
*/
export interface PatchError extends Error {
	/**
	* Error name.
	*/
	name: 'PatchError';

	/**
	* Error code.
	*/
	code: ErrorCode;

	/**
	* JSON Pointer which failed, or null if there is none.
	*/
	path: string | null;
}

/**
* Reason why a patch failed.
*/
export interface ApplyError {
	/**
	* Error code.
	*/
	code: ErrorCode;

	/**
	* Position of the failed operation, or null if the patch is not an array.
	*/
	operation: number | null;

	/**
	* JSON Pointer which failed, or null if there is none.
	*/
	path: string | null;

	/**
	* Short reason, without values from the document or patch.
	*/
	message: string;
}

/**
* Result of a patch which was applied.
*/
export interface ApplySuccess {
	ok: true;

	/**
	* New document.
	*/
	document: unknown;

	/**
	* Patch which reverses the change.
	*/
	undo: Patch;
}

/**
* Result of a patch which failed.
*/
export interface ApplyFailure {
	ok: false;

	/**
	* First error.
	*/
	errors: Array<ApplyError>;
}

/**
* Result of a patch.
*/
export type ApplyResult = ApplySuccess | ApplyFailure;

/**
* Applies a JSON Patch completely or not at all.
*
* ## Notes
*
* -   Does not change the document or the patch.
* -   The new document and the undo patch share values with the original document, so do not edit them in place.
*
* @param document - JSON document
* @param patch - JSON Patch
* @throws {PatchError} first argument must be a JSON value
* @returns result
*
* @example
* var patch = [
*     {
*         'op': 'remove',
*         'path': '/0'
*     }
* ];
* var result = apply( [ 'a', 'b' ], patch );
*
* var document = result.document;
* // returns [ 'b' ]
*/
export function apply( document: unknown, patch: Patch ): ApplyResult;

/**
* Joins reference tokens into a JSON Pointer.
*
* @param tokens - reference tokens
* @throws {PatchError} must provide an array of strings
* @returns JSON Pointer
*
* @example
* var pointer = formatPointer( [ 'a/b', '0' ] );
* // returns '/a~1b/0'
*/
export function formatPointer( tokens: ReadonlyArray<string> ): string;

/**
* Returns the value at a JSON Pointer.
*
* ## Notes
*
* -   Returns the value itself, not a copy.
*
* @param document - JSON document
* @param pointer - JSON Pointer
* @throws {PatchError} first argument must be a JSON value
* @throws {PatchError} second argument must be a valid JSON Pointer without forbidden keys
* @throws {PatchError} path must exist
* @returns value
*
* @example
* var value = getValue( [ 'a', 'b' ], '/1' );
* // returns 'b'
*/
export function getValue( document: unknown, pointer: string ): unknown;

/**
* Splits a JSON Pointer into reference tokens.
*
* ## Notes
*
* -   Checks only the syntax, so it accepts unsafe keys, such as `__proto__`.
*
* @param pointer - JSON Pointer
* @throws {PatchError} must provide a valid JSON Pointer
* @returns reference tokens
*
* @example
* var tokens = parsePointer( '/a~1b/0' );
* // returns [ 'a/b', '0' ]
*/
export function parsePointer( pointer: string ): Array<string>;
