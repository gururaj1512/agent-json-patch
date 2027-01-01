'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var resolvePath = require( './../lib/resolve_path.js' );
var toModelPath = require( './../lib/to_model_path.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/orders': 'id',
	'/orders/*/items': 'sku'
});
var STATE = {
	'tags': [ 'a' ],
	'orders': [
		{
			'id': 7,
			'items': [
				{
					'sku': '1'
				},
				{
					'sku': 'a/b'
				}
			]
		}
	]
};


// TESTS //

tape( 'toModelPath: the function replaces positions with IDs', function test( t ) {
	t.deepEqual( toModelPath( STATE, [ 'orders', '0' ], LISTS ), [ 'orders', '7' ], 'item' );
	t.deepEqual( toModelPath( STATE, [ 'orders', '0', 'items', '1', 'qty' ], LISTS ), [ 'orders', '7', 'items', 'a/b', 'qty' ], 'item in a list inside an item' );
	t.deepEqual( toModelPath( STATE, [ 'orders', '0', 'items', '0' ], LISTS ), [ 'orders', '7', 'items', '1' ], 'an ID which looks like another position' );
	t.end();
});

tape( 'toModelPath: the function keeps other tokens', function test( t ) {
	t.deepEqual( toModelPath( STATE, [], LISTS ), [], 'whole state' );
	t.deepEqual( toModelPath( STATE, [ 'orders' ], LISTS ), [ 'orders' ], 'list' );
	t.deepEqual( toModelPath( STATE, [ 'tags', '0' ], LISTS ), [ 'tags', '0' ], 'ordinary array' );
	t.deepEqual( toModelPath( STATE, [ 'orders', '5', 'items' ], LISTS ), [ 'orders', '5', 'items' ], 'position which does not exist' );
	t.deepEqual( toModelPath( STATE, [ 'orders', 'length' ], LISTS ), [ 'orders', 'length' ], 'length of a list' );
	t.deepEqual( toModelPath( STATE, [ 'a', 'b' ], LISTS ), [ 'a', 'b' ], 'missing property' );
	t.deepEqual( toModelPath( {
		'orders': {
			'0': {}
		}
	}, [ 'orders', '0' ], LISTS ), [ 'orders', '0' ], 'object instead of a list' );
	t.end();
});

tape( 'toModelPath: `arrayKeys` can name one item by its ID', function test( t ) {
	var lists = parseArrayKeys({
		'/orders': 'id',
		'/orders/7/items': 'sku'
	});
	t.deepEqual( toModelPath( STATE, [ 'orders', '0', 'items', '0' ], lists ), [ 'orders', '7', 'items', '1' ], 'compares the pattern with the ID' );
	t.end();
});

tape( 'toModelPath: the function reverses `resolvePath`', function test( t ) {
	var tokens = [ 'orders', '7', 'items', 'a/b', 'qty' ];
	t.deepEqual( toModelPath( STATE, resolvePath( STATE, tokens, LISTS ), LISTS ), tokens, 'returns the original path' );
	t.end();
});
