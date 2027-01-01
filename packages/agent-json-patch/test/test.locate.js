'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var locate = require( './../lib/locate.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/items': 'id'
});


// FUNCTIONS //

/**
* Creates a state.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'title': 'Chart',
		'tags': [ 'a', 'b' ],
		'items': [
			{
				'id': 'milk'
			},
			{
				'id': '0',
				'qty': 6
			}
		]
	};
}


// TESTS //

tape( 'locate: the function finds ordinary values', function test( t ) {
	var state = createState();

	t.deepEqual( locate( state, [ 'title' ], LISTS ), {
		'tokens': [ 'title' ],
		'parent': state,
		'field': null,
		'value': 'Chart'
	}, 'property' );

	t.deepEqual( locate( state, [ 'tags', '1' ], LISTS ), {
		'tokens': [ 'tags', '1' ],
		'parent': state.tags,
		'field': null,
		'value': 'b'
	}, 'array position' );

	t.deepEqual( locate( state, [], LISTS ), {
		'tokens': [],
		'parent': void 0,
		'field': null,
		'value': state
	}, 'whole state' );
	t.end();
});

tape( 'locate: the function finds items by ID', function test( t ) {
	var state = createState();

	t.deepEqual( locate( state, [ 'items', '0' ], LISTS ), {
		'tokens': [ 'items', '1' ],
		'parent': state.items,
		'field': 'id',
		'value': state.items[ 1 ]
	}, 'the ID 0 is not the position 0' );

	t.deepEqual( locate( state, [ 'items', '0', 'qty' ], LISTS ).tokens, [ 'items', '1', 'qty' ], 'field of an item' );

	t.deepEqual( locate( state, [ 'items', '1' ], LISTS ), {
		'tokens': [ 'items', '-' ],
		'parent': state.items,
		'field': 'id',
		'value': void 0
	}, 'a new item goes at the end' );
	t.end();
});

tape( 'locate: the value is undefined if there is none', function test( t ) {
	t.strictEqual( locate( createState(), [ 'a' ], LISTS ).value, void 0, 'missing property' );
	t.strictEqual( locate( createState(), [ 'a', 'b' ], LISTS ).parent, void 0, 'missing parent' );
	t.strictEqual( locate( createState(), [ 'tags', 'length' ], LISTS ).value, void 0, 'length of an array' );
	t.strictEqual( locate( createState(), [ 'toString' ], LISTS ).value, void 0, 'inherited property' );
	t.end();
});

tape( 'locate: a list which is not an array is ordinary data', function test( t ) {
	var place = locate( {
		'items': {
			'eggs': 1
		}
	}, [ 'items', 'eggs' ], LISTS );
	t.strictEqual( place.field, null, 'has no ID field' );
	t.strictEqual( place.value, 1, 'has the value' );
	t.end();
});

tape( 'locate: the function throws an error if an item above the value does not exist', function test( t ) {
	t.throws( locate.bind( null, createState(), [ 'items', 'tea', 'qty' ], LISTS ), {
		'code': 'NOT_FOUND'
	}, 'throws an error' );
	t.end();
});
