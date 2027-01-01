import { apply } from 'atomic-json-patch';
import { createView, formatErrors, safeApply } from './index';
import type { ErrorCode, Operation, Options, Patch, Problem, SafeApplyError, SafeApplyResult } from './index';


// VARIABLES //

interface State {
	title: string;
}

const options: Options = {
	'read': [ '/cart/**' ],
	'write': [ '/cart/items/**' ],
	'arrayKeys': {
		'/cart/items': 'id'
	},
	'maxCopiedValues': 100
};

declare const version: number | undefined;


// FUNCTIONS //

function validate( next: unknown ): Array<Problem> {
	return ( next === null ) ? [ { 'path': '', 'message': 'must not be empty' } ] : [];
}

function validateState( next: State ): Array<Problem> {
	return ( next.title === '' ) ? [ { 'path': '/title', 'message': 'must not be empty' } ] : [];
}

async function validateLater(): Promise<Array<Problem>> {
	return [];
}


// TESTS //

// `createView` returns a value whose type is not known...
{
	const view = createView( { 'title': 'Chart' }, options );
	createView( null, {} );
	createView( [ 1 ], Object.freeze( { 'read': Object.freeze( [ '/0' ] ) } ) );

	// @ts-expect-error
	view.title;
}

// The compiler reports an error if `createView` is not given a state and options...
{
	// @ts-expect-error
	createView();
	// @ts-expect-error
	createView( {} );
	// @ts-expect-error
	createView( {}, null );
	// @ts-expect-error
	createView( {}, [ '/title' ] );
}

// `safeApply` returns a new state and an undo patch, or errors...
{
	const result: SafeApplyResult = safeApply( {}, [], options );

	if ( result.ok ) {
		const state = result.state;
		const undo: Patch = result.undo;

		// The undo patch works with `atomic-json-patch`:
		apply( state, undo );

		// @ts-expect-error
		state.title;
		// @ts-expect-error
		result.errors;
	} else {
		const code: ErrorCode | undefined = result.errors[ 0 ]?.code;
		const operation: number | null | undefined = result.errors[ 0 ]?.operation;
		const path: string | null | undefined = result.errors[ 0 ]?.path;
		const message: string | undefined = result.errors[ 0 ]?.message;

		// @ts-expect-error
		result.state;
		// @ts-expect-error
		result.undo;

		code?.length;
		operation?.toFixed();
		path?.length;
		message?.length;
	}

	// The result must be checked first...
	// @ts-expect-error
	result.state;
}

// `safeApply` accepts any patch, as it comes from a model...
{
	const reply: unknown = JSON.parse( '[]' );
	safeApply( {}, reply, options );
	safeApply( {}, null, options );
	safeApply( null, [], options );
	safeApply( {}, [ { 'op': 'other' } ], options );
}

// A patch written by hand can be declared as a `Patch`, to have it checked...
{
	const operation: Operation = {
		'op': 'remove',
		'path': '/title'
	};
	const patch: Patch = [ operation ];
	safeApply( {}, patch, options );

	// @ts-expect-error
	const other: Patch = [ { 'op': 'other', 'path': '/title' } ];

	// @ts-expect-error
	const incomplete: Patch = [ { 'op': 'add', 'path': '/title' } ];
}

// The compiler reports an error if `safeApply` is not given three arguments...
{
	// @ts-expect-error
	safeApply();
	// @ts-expect-error
	safeApply( {} );
	// @ts-expect-error
	safeApply( {}, [] );
	// @ts-expect-error
	safeApply( {}, [], null );
}

// The compiler reports an error if an option is wrong...
{
	// @ts-expect-error
	safeApply( {}, [], { 'read': '/title' } );
	// @ts-expect-error
	safeApply( {}, [], { 'write': [ 5 ] } );
	// @ts-expect-error
	safeApply( {}, [], { 'arrayKeys': [ '/items' ] } );
	// @ts-expect-error
	safeApply( {}, [], { 'arrayKeys': { '/items': 5 } } );
	// @ts-expect-error
	safeApply( {}, [], { 'maxCopiedValues': '5' } );
	// @ts-expect-error
	safeApply( {}, [], { 'raed': [ '/title' ] } );
}

// `validate` may leave the type of the new state open, or declare its own...
{
	safeApply( {}, [], { 'validate': validate } );
	safeApply( {}, [], { 'validate': validateState } );
	safeApply( {}, [], { 'validate': () => Object.freeze( [] ) } );

	// Without a declared type, the new state must be checked first:
	// @ts-expect-error
	safeApply( {}, [], { 'validate': ( next ) => next.problems } );
}

// The compiler reports an error if `validate` does not return a list of problems...
{
	// @ts-expect-error
	safeApply( {}, [], { 'validate': true } );
	// @ts-expect-error
	safeApply( {}, [], { 'validate': () => true } );
	// @ts-expect-error
	safeApply( {}, [], { 'validate': () => {} } );
	// @ts-expect-error
	safeApply( {}, [], { 'validate': () => [ 'must not be empty' ] } );
	// @ts-expect-error
	safeApply( {}, [], { 'validate': () => [ { 'message': 'must not be empty' } ] } );
	// @ts-expect-error
	safeApply( {}, [], { 'validate': validateLater } );
}

// Both versions can be added to other options...
{
	safeApply( {}, [], { ...options, 'baseVersion': 1, 'currentVersion': 2 } );
}

// The compiler reports an error if only one version is given, or if one may be undefined...
{
	// @ts-expect-error
	safeApply( {}, [], { 'baseVersion': 1 } );
	// @ts-expect-error
	safeApply( {}, [], { 'currentVersion': 1 } );
	// @ts-expect-error
	safeApply( {}, [], { 'baseVersion': version, 'currentVersion': 1 } );
	// @ts-expect-error
	safeApply( {}, [], { 'baseVersion': '1', 'currentVersion': '1' } );
}

// An error has one of the codes in the README, and its `operation` and `path` may be null...
{
	const codes: Record<ErrorCode, string> = {
		'INVALID_ID': '',
		'INVALID_PATCH': '',
		'LIMIT_EXCEEDED': '',
		'NOT_FOUND': '',
		'READ_DENIED': '',
		'STALE_VERSION': '',
		'TEST_FAILED': '',
		'VALIDATION_FAILED': '',
		'WRITE_DENIED': ''
	};
	const error: SafeApplyError = {
		'code': 'STALE_VERSION',
		'operation': null,
		'path': null,
		'message': 'the state changed'
	};
	codes[ error.code ].length;
}

// `formatErrors` returns a string...
{
	const errors: ReadonlyArray<SafeApplyError> = [
		{
			'code': 'NOT_FOUND',
			'operation': 0,
			'path': null,
			'message': 'this path does not exist'
		}
	];
	const text: string = formatErrors( errors );
	formatErrors( [] );
	text.length;
}

// The compiler reports an error if `formatErrors` is not given errors...
{
	// @ts-expect-error
	formatErrors();
	// @ts-expect-error
	formatErrors( null );
	// @ts-expect-error
	formatErrors( [ 'a' ] );
	// @ts-expect-error
	formatErrors( safeApply( {}, [], options ) );
	// @ts-expect-error
	formatErrors( [ { 'code': 'OTHER', 'operation': null, 'path': null, 'message': 'a' } ] );
}
