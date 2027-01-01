'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var canHoldList = require( './../lib/can_hold_list.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/orders': 'id',
	'/orders/*/items': 'sku'
});


// TESTS //

tape( 'canHoldList: the function returns `true` for a list, and for everything above it', function test( t ) {
	t.strictEqual( canHoldList( [], LISTS ), true, 'whole state' );
	t.strictEqual( canHoldList( [ 'orders' ], LISTS ), true, 'list' );
	t.strictEqual( canHoldList( [ 'orders', 'o1' ], LISTS ), true, 'item with a list' );
	t.strictEqual( canHoldList( [ 'orders', 'o1', 'items' ], LISTS ), true, 'list without other lists' );
	t.end();
});

tape( 'canHoldList: the function returns `false` for other paths', function test( t ) {
	t.strictEqual( canHoldList( [ 'title' ], LISTS ), false, 'other path' );
	t.strictEqual( canHoldList( [ 'orders', 'o1', 'total' ], LISTS ), false, 'field next to a list' );
	t.strictEqual( canHoldList( [ 'orders', 'o1', 'items', 'eggs' ], LISTS ), false, 'item without a list' );
	t.strictEqual( canHoldList( [], [] ), false, 'no lists' );
	t.end();
});
