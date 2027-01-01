'use strict';

// MODULES //

var tape = require( 'tape' );
var apply = require( 'atomic-json-patch' ).apply;
var formatPointer = require( './../lib/engine.js' ).formatPointer;
var parsePointer = require( './../lib/engine.js' ).parsePointer;
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var resolvePath = require( './../lib/resolve_path.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/cart/items': 'id',
	'/orders': 'id',
	'/orders/*/items': 'sku'
});


// FUNCTIONS //

/**
* Creates a state with ID-based lists, and an ordinary array.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'cart': {
			'items': [
				{
					'id': 'milk',
					'qty': 1
				},
				{
					'id': 'bread',
					'qty': 2
				},
				{
					'id': 'eggs',
					'qty': 6,
					'tags': [ 'fresh', 'large' ]
				},
				{
					'id': 7,
					'qty': 1
				}
			]
		},
		'orders': [
			{
				'id': 'o1',
				'items': [
					{
						'sku': 'rice'
					}
				]
			},
			{
				'id': 'o2',
				'items': [
					{
						'sku': 'milk'
					},
					{
						'sku': 'rice'
					}
				]
			}
		],
		'tags': [ 'a', 'b' ]
	};
}

/**
* Resolves a JSON Pointer.
*
* @private
* @param {*} state - state
* @param {string} pointer - JSON Pointer with IDs
* @returns {string} JSON Pointer with positions
*/
function resolve( state, pointer ) {
	return formatPointer( resolvePath( state, parsePointer( pointer ), LISTS ) );
}


// TESTS //

tape( 'resolvePath: the function replaces an ID with the position of its item', function test( t ) {
	var state = createState();
	t.strictEqual( resolve( state, '/cart/items/milk' ), '/cart/items/0', 'finds the first item' );
	t.strictEqual( resolve( state, '/cart/items/eggs' ), '/cart/items/2', 'finds another item' );
	t.strictEqual( resolve( state, '/cart/items/eggs/qty' ), '/cart/items/2/qty', 'keeps the rest of the path' );
	t.strictEqual( resolve( state, '/cart/items/7/qty' ), '/cart/items/3/qty', 'finds a number ID' );
	t.end();
});

tape( 'resolvePath: the function replaces IDs in a list inside an item', function test( t ) {
	var state = createState();
	t.strictEqual( resolve( state, '/orders/o1/items/rice' ), '/orders/0/items/0', 'searches the first order' );
	t.strictEqual( resolve( state, '/orders/o2/items/rice' ), '/orders/1/items/1', 'searches the second order' );
	t.end();
});

tape( 'resolvePath: the function does not change other paths', function test( t ) {
	var paths;
	var state;
	var i;

	paths = [
		'',
		'/cart',
		'/cart/items',
		'/orders',
		'/tags/1',
		'/tags/-',
		'/tags/01',
		'/tags/length',
		'/missing',
		'/missing/items/eggs',
		'/tags/5/a',
		'/a~1b/c~0d'
	];
	state = createState();

	for ( i = 0; i < paths.length; i++ ) {
		t.strictEqual( resolve( state, paths[ i ] ), paths[ i ], 'keeps ' + JSON.stringify( paths[ i ] ) );
	}
	t.strictEqual( resolve( state, '/cart/items/eggs/tags/1' ), '/cart/items/2/tags/1', 'keeps positions in an ordinary array inside an item' );
	t.end();
});

tape( 'resolvePath: the function throws an error if no item has the ID', function test( t ) {
	var paths;
	var state;
	var i;

	paths = [
		'/cart/items/butter',
		'/cart/items/butter/qty',
		'/cart/items/Eggs',
		'/cart/items/',
		'/cart/items/a~1b',
		'/orders/o3/items/rice',
		'/orders/o1/items/milk'
	];
	state = createState();

	for ( i = 0; i < paths.length; i++ ) {
		t.throws( resolve.bind( null, state, paths[ i ] ), {
			'name': 'AgentPatchError',
			'code': 'NOT_FOUND',
			'path': paths[ i ],
			'message': 'no item has this ID'
		}, 'throws for ' + JSON.stringify( paths[ i ] ) );
	}
	t.end();
});

tape( 'resolvePath: the function does not accept a position in an ID-based list', function test( t ) {
	var paths;
	var state;
	var i;

	paths = [
		'/cart/items/0',
		'/cart/items/2/qty',
		'/cart/items/-',
		'/cart/items/length',
		'/orders/0/items/rice',
		'/orders/o1/items/0'
	];
	state = createState();

	for ( i = 0; i < paths.length; i++ ) {
		t.throws( resolve.bind( null, state, paths[ i ] ), /no item has this ID/, 'throws for ' + paths[ i ] );
	}
	t.end();
});

tape( 'resolvePath: an ID which looks like a position finds its own item', function test( t ) {
	var state = {
		'cart': {
			'items': [
				{
					'id': '1'
				},
				{
					'id': '0'
				}
			]
		}
	};
	t.strictEqual( resolve( state, '/cart/items/0' ), '/cart/items/1', 'finds the item with the ID `0`' );
	t.strictEqual( resolve( state, '/cart/items/1' ), '/cart/items/0', 'finds the item with the ID `1`' );
	t.end();
});

tape( 'resolvePath: the function throws an error if the IDs of a list on the path are not valid', function test( t ) {
	var state = createState();
	state.orders[ 1 ].items[ 1 ].sku = 'milk';
	t.throws( resolve.bind( null, state, '/orders/o2/items/milk' ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_ID',
		'path': '/orders/o2/items',
		'message': 'item at position 1 has the same ID in its `sku` field as another item'
	}, 'throws for a duplicate ID' );

	delete state.orders[ 1 ].items[ 1 ].sku;
	t.throws( resolve.bind( null, state, '/orders/o2/items/milk' ), /position 1 has no valid ID/, 'throws for a missing ID, even if another item matches' );
	t.end();
});

tape( 'resolvePath: the function treats a value which is not an array as ordinary data', function test( t ) {
	var state = {
		'cart': {
			'items': {
				'eggs': {
					'qty': 6
				}
			}
		},
		'orders': null
	};
	t.strictEqual( resolve( state, '/cart/items/eggs/qty' ), '/cart/items/eggs/qty', 'object' );
	t.strictEqual( resolve( state, '/orders/o1' ), '/orders/o1', 'null' );
	t.end();
});

tape( 'resolvePath: the function ignores inherited properties', function test( t ) {
	var state = Object.create( createState() );
	t.strictEqual( resolve( state, '/cart/items/eggs' ), '/cart/items/eggs', 'does not search an inherited list' );
	t.strictEqual( resolve( {}, '/toString/name' ), '/toString/name', 'does not read an inherited method' );
	t.end();
});

tape( 'resolvePath: a path in `arrayKeys` can name one item by its ID', function test( t ) {
	var lists = parseArrayKeys({
		'/orders': 'id',
		'/orders/o2/items': 'sku'
	});
	t.deepEqual( resolvePath( createState(), [ 'orders', 'o2', 'items', 'rice' ], lists ), [ 'orders', '1', 'items', '1' ], 'replaces both IDs' );
	t.deepEqual( resolvePath( createState(), [ 'orders', 'o1', 'items', '0' ], lists ), [ 'orders', '0', 'items', '0' ], 'uses positions in the list of another item' );
	t.end();
});

tape( 'resolvePath: the function supports a state which is a list itself', function test( t ) {
	var lists;
	var state;

	lists = parseArrayKeys({
		'': 'id'
	});
	state = [
		{
			'id': 'a'
		},
		{
			'id': 'b'
		}
	];
	t.deepEqual( resolvePath( state, [ 'b', 'id' ], lists ), [ '1', 'id' ], 'returns expected value' );
	t.end();
});

tape( 'resolvePath: resolving each operation again edits the right item after a removal', function test( t ) {
	var state;
	var patch;
	var i;

	// The example from the README: remove milk, then change eggs.
	state = createState();
	patch = [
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

	for ( i = 0; i < patch.length; i++ ) {
		patch[ i ].path = resolve( state, patch[ i ].path );
		state = apply( state, [ patch[ i ] ] ).document;
	}
	t.strictEqual( patch[ 1 ].path, '/cart/items/1/qty', 'uses the position after the removal' );
	t.strictEqual( state.cart.items[ 1 ].id, 'eggs', 'keeps the item' );
	t.strictEqual( state.cart.items[ 1 ].qty, 12, 'changes the right item' );
	t.strictEqual( state.cart.items[ 2 ].qty, 1, 'does not change the next item' );
	t.end();
});

tape( 'resolvePath: the function does not change its arguments', function test( t ) {
	var tokens;
	var state;

	tokens = Object.freeze( [ 'cart', 'items', 'eggs' ] );
	state = createState();

	t.deepEqual( resolvePath( state, tokens, LISTS ), [ 'cart', 'items', '2' ], 'accepts frozen tokens' );
	t.deepEqual( state, createState(), 'does not change the state' );
	t.end();
});
