import { apply, formatPointer, getValue, parsePointer } from './index';
import type { ApplyResult, ErrorCode, Patch, PatchError } from './index';


// TESTS //

// `apply` returns a new document and an undo patch, or errors...
{
	const patch: Patch = [
		{
			'op': 'add',
			'path': '/a',
			'value': 1
		},
		{
			'op': 'remove',
			'path': '/a'
		},
		{
			'op': 'replace',
			'path': '/a',
			'value': null
		},
		{
			'op': 'move',
			'from': '/a',
			'path': '/b'
		},
		{
			'op': 'copy',
			'from': '/a',
			'path': '/b'
		},
		{
			'op': 'test',
			'path': '/a',
			'value': [ 1 ]
		}
	];
	const result: ApplyResult = apply( {}, patch );

	if ( result.ok ) {
		const document: unknown = result.document;

		// The undo patch is a patch too:
		apply( document, result.undo );

		// @ts-expect-error
		result.errors;
	} else {
		const code: ErrorCode | undefined = result.errors[ 0 ]?.code;
		const operation: number | null | undefined = result.errors[ 0 ]?.operation;
		const path: string | null | undefined = result.errors[ 0 ]?.path;
		const message: string | undefined = result.errors[ 0 ]?.message;

		// @ts-expect-error
		result.document;

		// @ts-expect-error
		result.undo;

		code?.length;
		operation?.toFixed();
		path?.length;
		message?.length;
	}

	// The result must be checked first...
	// @ts-expect-error
	result.document;
}

// `apply` accepts any document, a frozen patch and a patch from `JSON.parse`...
{
	apply( null, [] );
	apply( 'a', Object.freeze( [] ) );
	apply( [ 1 ], JSON.parse( '[]' ) );
}

// The compiler reports an error if `apply` is not given a valid patch...
{
	// @ts-expect-error
	apply();
	// @ts-expect-error
	apply( {} );
	// @ts-expect-error
	apply( {}, {} );
	// @ts-expect-error
	apply( {}, null );
	// @ts-expect-error
	apply( {}, [ 'a' ] );
	// @ts-expect-error
	apply( {}, [ { 'op': 'other', 'path': '/a' } ] );
	// @ts-expect-error
	apply( {}, [ { 'op': 'remove' } ] );
	// @ts-expect-error
	apply( {}, [ { 'op': 'add', 'path': '/a' } ] );
	// @ts-expect-error
	apply( {}, [ { 'op': 'move', 'path': '/a' } ] );
}

// `formatPointer` returns a string...
{
	const pointer: string = formatPointer( [ 'a/b', '0' ] );
	formatPointer( [] );
	formatPointer( Object.freeze( [ 'a' ] ) );
	pointer.length;
}

// The compiler reports an error if `formatPointer` is not given an array of strings...
{
	// @ts-expect-error
	formatPointer();
	// @ts-expect-error
	formatPointer( '/a' );
	// @ts-expect-error
	formatPointer( [ 'a', 0 ] );
	// @ts-expect-error
	formatPointer( null );
}

// `getValue` returns a value whose type is not known...
{
	const value: unknown = getValue( [ 'a' ], '/0' );
	getValue( null, '' );

	// @ts-expect-error
	value.length;
}

// The compiler reports an error if `getValue` is not given a document and a string...
{
	// @ts-expect-error
	getValue();
	// @ts-expect-error
	getValue( {} );
	// @ts-expect-error
	getValue( {}, [ 'a' ] );
	// @ts-expect-error
	getValue( {}, null );
}

// `parsePointer` returns an array of strings...
{
	const tokens: Array<string> = parsePointer( '/a~1b/0' );
	tokens.length;
}

// The compiler reports an error if `parsePointer` is not given a string...
{
	// @ts-expect-error
	parsePointer();
	// @ts-expect-error
	parsePointer( 5 );
	// @ts-expect-error
	parsePointer( null );
	// @ts-expect-error
	parsePointer( [ 'a' ] );
}

// A `PatchError` is an error with a code and a path...
{
	const error = new Error( 'a' ) as PatchError;
	const code: 'INVALID_DOCUMENT' | 'INVALID_PATCH' | 'INVALID_POINTER' | 'NOT_FOUND' | 'TEST_FAILED' = error.code;
	const message: string = error.message;

	// @ts-expect-error
	error.path.length;

	if ( error.path !== null ) {
		error.path.length;
	}

	// @ts-expect-error
	error.code = 'OTHER';

	code.length;
	message.length;
}
