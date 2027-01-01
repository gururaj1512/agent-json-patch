'use strict';

// MODULES //

var tape = require( 'tape' );
var getIds = require( './../lib/get_ids.js' );


// FUNCTIONS //

/**
* Creates a list of items.
*
* @private
* @param {Array} ids - ID of each item
* @returns {Array<Object>} list
*/
function createList( ids ) {
	return ids.map( createItem );
}

/**
* Creates an item.
*
* @private
* @param {*} id - ID of the item
* @returns {Object} item
*/
function createItem( id ) {
	return {
		'id': id,
		'qty': 1
	};
}


// TESTS //

tape( 'getIds: the function returns the ID of every item, in order', function test( t ) {
	t.deepEqual( getIds( createList( [ 'milk', 'bread', 'eggs' ] ), 'id', [] ), [ 'milk', 'bread', 'eggs' ], 'returns expected value' );
	t.deepEqual( getIds( createList( [ 'b', '2', 'a', '1' ] ), 'id', [] ), [ 'b', '2', 'a', '1' ], 'does not sort IDs which look like numbers' );
	t.deepEqual( getIds( [], 'id', [] ), [], 'returns an empty array for an empty list' );
	t.end();
});

tape( 'getIds: the function returns number IDs as text', function test( t ) {
	t.deepEqual( getIds( createList( [ 10, 0, -1, 1.5 ] ), 'id', [] ), [ '10', '0', '-1', '1.5' ], 'returns expected value' );
	t.end();
});

tape( 'getIds: the function reads the given field', function test( t ) {
	var list = [
		{
			'id': 'same',
			'a/b': 'milk'
		},
		{
			'id': 'same',
			'a/b': 'eggs'
		}
	];
	t.deepEqual( getIds( list, 'a/b', [] ), [ 'milk', 'eggs' ], 'returns expected value' );
	t.end();
});

tape( 'getIds: the function throws an error if an item has no valid ID', function test( t ) {
	var inherited;
	var items;
	var list;
	var i;

	// An object which inherits its ID from an object without a prototype:
	inherited = Object.create( null );
	inherited.id = 'eggs';
	inherited = Object.create( inherited );
	items = [
		{},
		inherited,
		createItem( '' ),
		createItem( null ),
		createItem( void 0 ),
		createItem( true ),
		createItem( NaN ),
		createItem( [ 'eggs' ] ),
		createItem( '__proto__' ),
		createItem( 'constructor' ),
		'eggs',
		5,
		null,
		void 0,
		[]
	];

	for ( i = 0; i < items.length; i++ ) {
		list = [ createItem( 'milk' ), items[ i ] ];
		t.throws( getIds.bind( null, list, 'id', [ 'cart', 'items' ] ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_ID',
			'path': '/cart/items',
			'message': 'item at position 1 has no valid ID in its `id` field'
		}, 'throws for item ' + i );
	}
	t.throws( getIds.bind( null, new Array( 1 ), 'id', [] ), /position 0 has no valid ID/, 'throws for a list with a hole' );
	t.end();
});

tape( 'getIds: the function throws an error if two items have the same ID', function test( t ) {
	var lists;
	var i;

	lists = [
		[ 'milk', 'eggs', 'milk' ],
		[ 10, 'eggs', '10' ],
		[ '10', 'eggs', 10 ],
		[ 0, 'eggs', -0 ]
	];

	for ( i = 0; i < lists.length; i++ ) {
		t.throws( getIds.bind( null, createList( lists[ i ] ), 'id', [ 'cart', 'items' ] ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_ID',
			'path': '/cart/items',
			'message': 'item at position 2 has the same ID in its `id` field as another item'
		}, 'throws for list ' + i );
	}
	t.end();
});

tape( 'getIds: the function treats similar IDs as different', function test( t ) {
	var ids = [ 'eggs', 'Eggs', 'eggs ', '1', '01', '1.0', '\u00e9', 'e\u0301' ];
	t.deepEqual( getIds( createList( ids ), 'id', [] ), ids, 'returns every ID' );
	t.end();
});

tape( 'getIds: an error never contains an ID', function test( t ) {
	var lists;
	var i;

	lists = [
		[ 'secret', 'secret' ],
		[ 'secret', [ 'secret' ] ]
	];

	for ( i = 0; i < lists.length; i++ ) {
		try {
			getIds( createList( lists[ i ] ), 'id', [ 'items' ] );
			t.fail( 'should throw' );
		} catch ( error ) {
			t.strictEqual( JSON.stringify( error ).includes( 'secret' ), false, 'list ' + i );
		}
	}
	t.end();
});

tape( 'getIds: the function does not change the list', function test( t ) {
	var list = Object.freeze( createList( [ 10, 'eggs' ] ).map( Object.freeze ) );
	t.deepEqual( getIds( list, 'id', [] ), [ '10', 'eggs' ], 'accepts frozen items' );
	t.strictEqual( list[ 0 ].id, 10, 'keeps the number' );
	t.end();
});
