import type { Patch } from 'atomic-json-patch';

export type { Operation, Patch } from 'atomic-json-patch';

/**
* Problem which a validator found in the new state.
*/
export interface Problem {
	/**
	* JSON Pointer, with positions instead of IDs.
	*/
	path: string;

	/**
	* Short reason, which the model will read.
	*/
	message: string;
}

/**
* Options which do not depend on a version.
*/
export interface BaseOptions {
	/**
	* Paths the model may read. Default: none.
	*/
	read?: ReadonlyArray<string>;

	/**
	* Paths the model may change. Default: none.
	*/
	write?: ReadonlyArray<string>;

	/**
	* Path of each ID-based list, mapped to the name of its ID field.
	*/
	arrayKeys?: Readonly<Record<string, string>>;

	/**
	* Number of JSON values which `copy` may add in one patch. Default: 10000.
	*/
	maxCopiedValues?: number;

	/**
	* Returns the problems of the new state, or an empty array if it is valid.
	*
	* ## Notes
	*
	* -   Written as a method, as TypeScript then also accepts a function which declares your own type for `next`.
	*
	* @param next - copy of the new state
	* @returns problems
	*/
	validate?( next: unknown ): ReadonlyArray<Problem>;
}

/**
* Versions to compare. Pass both or neither.
*/
export type VersionOptions = {
	/**
	* Version which the model read.
	*/
	baseVersion: number;

	/**
	* Version of the state you have now.
	*/
	currentVersion: number;
} | {
	baseVersion?: never;
	currentVersion?: never;
};

/**
* Options of `createView` and `safeApply`.
*/
export type Options = BaseOptions & VersionOptions;

/**
* Error codes.
*/
export type ErrorCode = 'INVALID_ID' | 'INVALID_PATCH' | 'LIMIT_EXCEEDED' | 'NOT_FOUND' | 'READ_DENIED' | 'STALE_VERSION' | 'TEST_FAILED' | 'VALIDATION_FAILED' | 'WRITE_DENIED';

/**
* Reason why a patch failed.
*/
export interface SafeApplyError {
	/**
	* Error code.
	*/
	code: ErrorCode;

	/**
	* Position of the failed operation, or null if the error is not about one operation.
	*/
	operation: number | null;

	/**
	* JSON Pointer which failed, with IDs, or null if there is none.
	*/
	path: string | null;

	/**
	* Short reason the model can act on.
	*/
	message: string;
}

/**
* Result of a patch which was applied.
*/
export interface SafeApplySuccess {
	ok: true;

	/**
	* New state, with lists as arrays.
	*/
	state: unknown;

	/**
	* Patch which reverses the change, with positions instead of IDs.
	*/
	undo: Patch;
}

/**
* Result of a patch which failed.
*/
export interface SafeApplyFailure {
	ok: false;

	/**
	* One error for a failed operation, or one for each problem from `validate`.
	*/
	errors: Array<SafeApplyError>;
}

/**
* Result of a patch.
*/
export type SafeApplyResult = SafeApplySuccess | SafeApplyFailure;

/**
* Returns a copy of a state with only what the model may read, and with ID-based lists as objects.
*
* ## Notes
*
* -   Nothing is readable by default.
*
* @param state - JSON state, with lists as arrays
* @param options - options
* @throws must provide valid options
* @throws readable values must be JSON, and every item of an ID-based list must have a valid and unique ID
* @returns view, or null if nothing is readable
*
* @example
* var state = {
*     'title': 'Chart',
*     'owner': 'Ana'
* };
* var options = {
*     'read': [ '/title' ]
* };
*
* var view = createView( state, options );
* // returns { 'title': 'Chart' }
*/
export function createView( state: unknown, options: Options ): unknown;

/**
* Applies a patch from a model completely or not at all, if the model may do everything in it.
*
* ## Notes
*
* -   Does not change the state or the patch.
* -   Returns an error if the patch fails, and throws only if the state or the options are wrong.
*
* @param state - JSON state, not the view
* @param patch - JSON Patch from the model, which may be wrong
* @param options - options
* @throws must provide valid options, and the validator must return an array of problems
* @throws state must be JSON, and every item of an ID-based list must have a valid and unique ID
* @returns result
*
* @example
* var patch = [
*     {
*         'op': 'replace',
*         'path': '/title',
*         'value': 'Sales chart'
*     }
* ];
* var options = {
*     'write': [ '/title' ]
* };
* var state = {
*     'title': 'Chart'
* };
* var result = safeApply( state, patch, options );
*
* var newState = result.state;
* // returns { 'title': 'Sales chart' }
*/
export function safeApply( state: unknown, patch: unknown, options: Options ): SafeApplyResult;

/**
* Writes errors as text for the model, with one line for each error.
*
* @param errors - errors, from `safeApply`
* @throws must provide an array of errors
* @returns text
*
* @example
* var errors = [
*     {
*         'code': 'VALIDATION_FAILED',
*         'operation': null,
*         'path': '/items/eggs/qty',
*         'message': 'must be a whole number'
*     }
* ];
*
* var text = formatErrors( errors );
* // returns '/items/eggs/qty: must be a whole number'
*/
export function formatErrors( errors: ReadonlyArray<SafeApplyError> ): string;
