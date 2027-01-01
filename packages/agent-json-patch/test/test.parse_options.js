'use strict';

// MODULES //

var tape = require( 'tape' );
var parseOptions = require( './../lib/parse_options.js' );


// FUNCTIONS //

/**
* Does nothing.
*
* @private
*/
function noop() {}


// TESTS //

tape( 'parseOptions: main export is a function', function test( t ) {
	t.strictEqual( typeof parseOptions, 'function', 'main export is a function' );
	t.end();
});

tape( 'parseOptions: the function prepares every option', function test( t ) {
	var expected;
	var actual;

	actual = parseOptions({
		'read': [ '/title', '/cart/**' ],
		'write': [ '/cart/items/*/qty' ],
		'arrayKeys': {
			'/cart/items': 'id'
		},
		'maxCopiedValues': 0,
		'validate': noop
	});
	expected = {
		'read': [ [ 'title' ], [ 'cart', '**' ] ],
		'write': [ [ 'cart', 'items', '*', 'qty' ] ],
		'lists': [
			{
				'pattern': [ 'cart', 'items' ],
				'field': 'id'
			}
		],
		'maxCopiedValues': 0,
		'validate': noop
	};
	t.deepEqual( actual, expected, 'returns expected value' );
	t.end();
});

tape( 'parseOptions: a missing option allows nothing', function test( t ) {
	var expected = {
		'read': [],
		'write': [],
		'lists': [],
		'maxCopiedValues': 10000,
		'validate': null
	};
	t.deepEqual( parseOptions( {} ), expected, 'no options' );
	t.deepEqual( parseOptions({
		'read': void 0,
		'write': void 0,
		'arrayKeys': void 0
	}), expected, 'undefined options' );
	t.end();
});

tape( 'parseOptions: the function throws an error if not provided an object', function test( t ) {
	var values;
	var i;

	values = [
		'/cart',
		5,
		true,
		null,
		void 0,
		[],
		new Map(),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseOptions.bind( null, values[ i ] ), {
			'name': 'TypeError',
			'message': 'invalid argument. Options argument must be an object.'
		}, 'throws for value ' + i );
	}
	t.end();
});

tape( 'parseOptions: the function throws an error if `read` or `write` is not an array', function test( t ) {
	var values;
	var i;

	values = [
		'/cart',
		5,
		true,
		null,
		{},
		new Set( [ '/cart' ] )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseOptions.bind( null, {
			'read': values[ i ]
		}), {
			'name': 'TypeError',
			'message': 'invalid option. `read` must be an array of paths.'
		}, 'throws for `read` with value ' + i );

		t.throws( parseOptions.bind( null, {
			'write': values[ i ]
		}), {
			'name': 'TypeError',
			'message': 'invalid option. `write` must be an array of paths.'
		}, 'throws for `write` with value ' + i );
	}
	t.end();
});

tape( 'parseOptions: the function throws an error if `maxCopiedValues` is not a nonnegative integer', function test( t ) {
	var values;
	var i;

	values = [ '5', -1, 1.5, NaN, Infinity, null, [], true ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseOptions.bind( null, {
			'maxCopiedValues': values[ i ]
		}), {
			'name': 'TypeError',
			'message': 'invalid option. `maxCopiedValues` must be a nonnegative integer.'
		}, 'throws for ' + String( values[ i ] ) );
	}
	t.end();
});

tape( 'parseOptions: the function throws an error if `validate` is not a function', function test( t ) {
	var values;
	var i;

	values = [ 'a', 5, null, true, [], {} ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseOptions.bind( null, {
			'validate': values[ i ]
		}), {
			'name': 'TypeError',
			'message': 'invalid option. `validate` must be a function.'
		}, 'throws for ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'parseOptions: the function throws an error if a path or `arrayKeys` is not valid', function test( t ) {
	t.throws( parseOptions.bind( null, {
		'read': [ '/title', 'cart' ]
	}), /must be empty or start with `\/`.*Path: `cart`/, 'path in `read`' );

	t.throws( parseOptions.bind( null, {
		'write': [ 5 ]
	}), /Each path must be a string/, 'path in `write`' );

	t.throws( parseOptions.bind( null, {
		'read': new Array( 1 )
	}), /Each path must be a string/, 'array with a hole' );

	t.throws( parseOptions.bind( null, {
		'arrayKeys': null
	}), /`arrayKeys` must be an object/, '`arrayKeys`' );
	t.end();
});

tape( 'parseOptions: the function does not change the options', function test( t ) {
	var options = Object.freeze({
		'read': Object.freeze( [ '/cart' ] )
	});
	t.deepEqual( parseOptions( options ).read, [ [ 'cart' ] ], 'accepts frozen options' );
	t.end();
});
