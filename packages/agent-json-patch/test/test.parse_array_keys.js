'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );


// TESTS //

tape( 'parseArrayKeys: main export is a function', function test( t ) {
	t.strictEqual( typeof parseArrayKeys, 'function', 'main export is a function' );
	t.end();
});

tape( 'parseArrayKeys: the function returns the pattern and field of each list', function test( t ) {
	var expected;
	var actual;

	actual = parseArrayKeys({
		'/orders': 'id',
		'/orders/*/items': 'sku',
		'/a~1b': 'name'
	});
	expected = [
		{
			'pattern': [ 'orders' ],
			'field': 'id'
		},
		{
			'pattern': [ 'orders', '*', 'items' ],
			'field': 'sku'
		},
		{
			'pattern': [ 'a/b' ],
			'field': 'name'
		}
	];
	t.deepEqual( actual, expected, 'returns expected value' );
	t.end();
});

tape( 'parseArrayKeys: the function supports a document which is a list itself', function test( t ) {
	var expected;
	var actual;

	actual = parseArrayKeys({
		'': 'id'
	});
	expected = [
		{
			'pattern': [],
			'field': 'id'
		}
	];
	t.deepEqual( actual, expected, 'returns expected value' );
	t.end();
});

tape( 'parseArrayKeys: the function returns an empty list for an empty object', function test( t ) {
	t.deepEqual( parseArrayKeys( {} ), [], 'returns expected value' );
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if not provided an object', function test( t ) {
	var values;
	var i;

	values = [
		'/cart/items',
		5,
		true,
		null,
		void 0,
		[],
		[ '/cart/items' ],
		new Map(),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseArrayKeys.bind( null, values[ i ] ), {
			'name': 'TypeError',
			'message': 'invalid option. `arrayKeys` must be an object.'
		}, 'throws for value ' + i );
	}
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if a path is not a valid pattern', function test( t ) {
	t.throws( parseArrayKeys.bind( null, {
		'cart/items': 'id'
	}), /must be empty or start with `\/`.*Path: `cart\/items`/, 'throws if the path does not start with `/`' );

	t.throws( parseArrayKeys.bind( null, {
		'/constructor': 'id'
	}), /must not contain `__proto__`.*Path: `\/constructor`/, 'throws if the path has a forbidden key' );
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if a path contains `**`', function test( t ) {
	t.throws( parseArrayKeys.bind( null, {
		'/cart/**': 'id'
	}), {
		'name': 'Error',
		'message': 'invalid option. Path in `arrayKeys` must not contain `**`. Path: `/cart/**`.'
	}, 'throws an error' );
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if a field is not a string', function test( t ) {
	var values;
	var i;

	values = [
		5,
		true,
		null,
		void 0,
		[ 'id' ],
		{},
		Symbol( 'id' )
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( parseArrayKeys.bind( null, {
			'/cart/items': values[ i ]
		}), {
			'name': 'TypeError',
			'message': 'invalid option. ID field in `arrayKeys` must be a string. Path: `/cart/items`.'
		}, 'throws for value ' + i );
	}
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if a field is a forbidden key', function test( t ) {
	var fields;
	var i;

	fields = [ '__proto__', 'constructor', 'prototype' ];

	for ( i = 0; i < fields.length; i++ ) {
		t.throws( parseArrayKeys.bind( null, {
			'/cart/items': fields[ i ]
		}), {
			'name': 'Error',
			'message': 'invalid option. ID field in `arrayKeys` must not be `__proto__`, `constructor` or `prototype`. Path: `/cart/items`.'
		}, 'throws for ' + fields[ i ] );
	}
	t.end();
});

tape( 'parseArrayKeys: the function throws an error if two paths can match the same list, but have different fields', function test( t ) {
	t.throws( parseArrayKeys.bind( null, {
		'/title': 'id',
		'/orders/*/items': 'sku',
		'/orders/o1/items': 'id'
	}), {
		'name': 'Error',
		'message': 'invalid option. Two paths in `arrayKeys` can match the same list, but have different ID fields. Paths: `/orders/*/items` and `/orders/o1/items`.'
	}, 'names both paths' );

	t.throws( parseArrayKeys.bind( null, {
		'/orders/o1/items': 'id',
		'/orders/*/items': 'sku'
	}), /can match the same list/, 'throws in the other order' );

	// Both match `/a/b`:
	t.throws( parseArrayKeys.bind( null, {
		'/a/*': 'id',
		'/*/b': 'sku'
	}), /can match the same list/, 'throws if each path has a wildcard at a different segment' );
	t.end();
});

tape( 'parseArrayKeys: the function accepts similar paths which are not in conflict', function test( t ) {
	var lists;

	lists = parseArrayKeys({
		'/orders/*/items': 'id',
		'/orders/o1/items': 'id'
	});
	t.strictEqual( lists.length, 2, 'accepts the same list with the same field' );

	lists = parseArrayKeys({
		'/orders': 'id',
		'/orders/*': 'sku',
		'/orders/*/items': 'name'
	});
	t.strictEqual( lists.length, 3, 'accepts lists at different depths' );

	lists = parseArrayKeys({
		'/orders/*/items': 'sku',
		'/orders/*/notes': 'id'
	});
	t.strictEqual( lists.length, 2, 'accepts different lists of the same item' );
	t.end();
});

tape( 'parseArrayKeys: the function does not change its argument', function test( t ) {
	var arrayKeys = Object.freeze({
		'/cart/items': 'id'
	});
	t.strictEqual( parseArrayKeys( arrayKeys ).length, 1, 'accepts a frozen object' );
	t.end();
});
