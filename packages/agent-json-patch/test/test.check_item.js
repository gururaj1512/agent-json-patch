'use strict';

// MODULES //

var tape = require( 'tape' );
var checkItem = require( './../lib/check_item.js' );


// FUNCTIONS //

/**
* Creates an item.
*
* @private
* @param {*} id - ID of the item
* @returns {Object} item
*/
function create( id ) {
	return {
		'id': id,
		'name': 'secret'
	};
}


// TESTS //

tape( 'checkItem: the function accepts an item with the ID from its path', function test( t ) {
	t.doesNotThrow( checkItem.bind( null, create( 'eggs' ), [ 'items', 'eggs' ], 'id', void 0 ), 'new item' );
	t.doesNotThrow( checkItem.bind( null, create( 'eggs' ), [ 'items', 'eggs' ], 'id', create( 'eggs' ) ), 'stored item' );
	t.doesNotThrow( checkItem.bind( null, create( 10 ), [ 'items', '10' ], 'id', void 0 ), 'number' );
	t.doesNotThrow( checkItem.bind( null, create( 'a/b' ), [ 'items', 'a/b' ], 'id', void 0 ), 'special character' );
	t.end();
});

tape( 'checkItem: the function throws an error if the ID is missing or different', function test( t ) {
	var items;
	var i;

	items = [
		create( 'milk' ),
		create( 'Eggs' ),
		create( 'eggs ' ),
		create( '' ),
		create( null ),
		create( [ 'eggs' ] ),
		{},
		[ 'eggs' ],
		'eggs',
		null,
		Object.create( create( 'eggs' ) )
	];

	for ( i = 0; i < items.length; i++ ) {
		t.throws( checkItem.bind( null, items[ i ], [ 'items', 'eggs' ], 'id', void 0 ), {
			'name': 'AgentPatchError',
			'code': 'INVALID_ID',
			'path': '/items/eggs',
			'message': 'the item must be an object, and its `id` field must have the same ID as its path'
		}, 'throws for item ' + i );
	}
	t.throws( checkItem.bind( null, create( '' ), [ 'items', '' ], 'id', void 0 ), {
		'code': 'INVALID_ID'
	}, 'an empty ID is not valid, even if both are the same' );
	t.throws( checkItem.bind( null, create( '-' ), [ 'items', '0' ], 'id', void 0 ), {
		'code': 'INVALID_ID'
	}, 'a position is not an ID' );
	t.end();
});

tape( 'checkItem: the function throws an error if a number becomes a string, or a string a number', function test( t ) {
	t.throws( checkItem.bind( null, create( '10' ), [ 'items', '10' ], 'id', create( 10 ) ), {
		'code': 'INVALID_ID',
		'path': '/items/10',
		'message': 'the ID in the `id` field must stay a number'
	}, 'number to string' );
	t.throws( checkItem.bind( null, create( 10 ), [ 'items', '10' ], 'id', create( '10' ) ), {
		'code': 'INVALID_ID',
		'path': '/items/10',
		'message': 'the ID in the `id` field must stay a string'
	}, 'string to number' );
	t.end();
});
