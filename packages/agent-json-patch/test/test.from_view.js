'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var createView = require( './../lib/create_view.js' );
var fromView = require( './../lib/from_view.js' );


// VARIABLES //

var KEYS = {
	'/items': 'id',
	'/items/*/parts': 'sku',
	'/groups/*/users': 'id'
};
var LISTS = parseArrayKeys( KEYS );


// FUNCTIONS //

/**
* Creates an object from JSON, as the model does.
*
* @private
* @param {*} value - value to copy
* @returns {*} copy
*/
function copy( value ) {
	return JSON.parse( JSON.stringify( value ) );
}

/**
* Creates a state which uses every kind of list.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'title': 'Chart',
		'items': [
			{
				'id': 'milk',
				'parts': [
					{
						'sku': '2'
					},
					{
						'sku': '1'
					}
				]
			},
			{
				'id': 10,
				'tags': [ 'x', 'y' ]
			},
			{
				'id': 'eggs',
				'parts': []
			}
		],
		'groups': [
			{
				'users': [
					{
						'id': 'u2'
					},
					{
						'id': 'u1'
					}
				]
			},
			null
		]
	};
}

/**
* Creates items by ID.
*
* @private
* @param {Array} ids - ID of each item
* @returns {Object} items
*/
function createItems( ids ) {
	var out;
	var i;

	out = {};

	for ( i = 0; i < ids.length; i++ ) {
		out[ ids[ i ] ] = {
			'id': ids[ i ]
		};
	}
	return out;
}

/**
* Returns the ID of an item.
*
* @private
* @param {Object} item - item
* @returns {(string|number)} ID
*/
function getId( item ) {
	return item.id;
}


// TESTS //

tape( 'fromView: main export is a function', function test( t ) {
	t.strictEqual( typeof fromView, 'function', 'main export is a function' );
	t.end();
});

tape( 'fromView: the function reverses `createView`', function test( t ) {
	var state;
	var view;

	state = createState();
	view = copy( createView( state, {
		'read': [ '' ],
		'arrayKeys': KEYS
	}) );
	t.strictEqual( Object.keys( view.items )[ 0 ], '10', 'the view has another order' );
	t.deepEqual( fromView( view, [], state, LISTS ), state, 'returns the state, in the stored order' );
	t.deepEqual( fromView( view.items, [ 'items' ], state.items, LISTS ), state.items, 'works for a list' );
	t.deepEqual( fromView( view.items.milk, [ 'items', 'milk' ], state.items[ 0 ], LISTS ), state.items[ 0 ], 'works for a list inside an item' );
	t.end();
});

tape( 'fromView: stored items keep their order, and new items go at the end', function test( t ) {
	var current;
	var out;

	current = [
		{
			'id': 'c'
		},
		{
			'id': 'a'
		},
		{
			'id': 'b'
		}
	];
	out = fromView( createItems( [ 'z', 'b', 'd', 'c' ] ), [ 'items' ], current, LISTS );
	t.deepEqual( out.map( getId ), [ 'c', 'b', 'z', 'd' ], 'keeps c and b, removes a, and adds z and d' );
	t.end();
});

tape( 'fromView: the function uses the new values, and does not merge them with stored ones', function test( t ) {
	var out = fromView( createItems( [ 'eggs' ] ), [ 'items' ], [
		{
			'id': 'eggs',
			'qty': 6
		}
	], LISTS );
	t.deepEqual( out, [
		{
			'id': 'eggs'
		}
	], 'returns the new item' );
	t.end();
});

tape( 'fromView: the function works without a stored list', function test( t ) {
	var values;
	var i;

	values = [ void 0, null, 'abc', {}, [] ];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( fromView( createItems( [ 'b', 'a' ] ), [ 'items' ], values[ i ], LISTS ).map( getId ), [ 'b', 'a' ], 'stored value ' + i );
	}
	t.deepEqual( fromView( {}, [ 'items' ], void 0, LISTS ), [], 'an empty object becomes an empty array' );
	t.end();
});

tape( 'fromView: other values stay as they are', function test( t ) {
	var values;
	var tags;
	var i;

	values = [ 'a', 0, false, null ];
	tags = [ 'a' ];

	for ( i = 0; i < values.length; i++ ) {
		t.strictEqual( fromView( values[ i ], [ 'items' ], [], LISTS ), values[ i ], 'the validator can reject ' + values[ i ] );
	}
	t.strictEqual( fromView( tags, [ 'tags' ], void 0, LISTS ), tags, 'an ordinary array is not copied' );
	t.deepEqual( fromView( createItems( [ 'a' ] ), [ 'other' ], void 0, LISTS ), createItems( [ 'a' ] ), 'ordinary object' );
	t.deepEqual( fromView( createItems( [ 'a' ] ), [ 'items' ], void 0, [] ), createItems( [ 'a' ] ), 'no lists' );
	t.end();
});

tape( 'fromView: the function throws an error for an array instead of an object with IDs', function test( t ) {
	t.throws( fromView.bind( null, [], [ 'items' ], [], LISTS ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_ID',
		'path': '/items',
		'message': 'this list must be an object, with the ID of each item as its key'
	}, 'list' );

	t.throws( fromView.bind( null, {
		'id': 'milk',
		'parts': []
	}, [ 'items', 'milk' ], void 0, LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/milk/parts'
	}, 'list inside an item' );
	t.end();
});

tape( 'fromView: the function throws an error if a key is not the ID of its item', function test( t ) {
	t.throws( fromView.bind( null, {
		'items': {
			'eggs': {
				'id': 'milk'
			}
		}
	}, [], void 0, LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/eggs'
	}, 'list' );

	t.throws( fromView.bind( null, {
		'milk': {
			'id': 'milk',
			'parts': {
				'a/b': {
					'id': 'a/b'
				}
			}
		}
	}, [ 'items' ], void 0, LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/milk/parts/a~1b'
	}, 'each list has its own ID field' );

	t.throws( fromView.bind( null, createItems( [ '10' ] ), [ 'items' ], createState().items, LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/10'
	}, 'a number ID must stay a number' );
	t.end();
});

tape( 'fromView: an undefined item counts as absent', function test( t ) {
	t.deepEqual( fromView( {
		'eggs': void 0
	}, [ 'items' ], [
		{
			'id': 'eggs'
		}
	], LISTS ), [], 'returns an empty list' );
	t.end();
});

tape( 'fromView: inherited names are ordinary IDs', function test( t ) {
	t.deepEqual( fromView( createItems( [ 'toString' ] ), [ 'items' ], [
		{
			'id': 'valueOf'
		}
	], LISTS ).map( getId ), [ 'toString' ], 'does not find inherited properties' );
	t.end();
});

tape( 'fromView: the function does not change its arguments', function test( t ) {
	var value;
	var state;

	state = createState();
	value = copy( createView( state, {
		'read': [ '' ],
		'arrayKeys': KEYS
	}) );
	delete value.items.milk;
	value.items.tea = {
		'id': 'tea'
	};
	fromView( value, [], state, LISTS );

	t.deepEqual( state, createState(), 'does not change the state' );
	t.deepEqual( Object.keys( value.items ), [ '10', 'eggs', 'tea' ], 'does not change the value' );
	t.strictEqual( Array.isArray( value.items ), false, 'the value still has an object' );
	t.end();
});
