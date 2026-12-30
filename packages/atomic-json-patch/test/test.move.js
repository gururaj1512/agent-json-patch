'use strict';

// MODULES //

var tape = require( 'tape' );
var parsePointer = require( './../lib/parse_pointer.js' );
var PatchError = require( './../lib/patch_error.js' );
var replace = require( './../lib/replace.js' );
var remove = require( './../lib/remove.js' );
var move = require( './../lib/move.js' );
var add = require( './../lib/add.js' );


// VARIABLES //

// Operations which an undo list can contain:
var OPERATIONS = {
	'add': add,
	'remove': remove,
	'replace': replace
};


// FUNCTIONS //

/**
* Applies a list of undo operations.
*
* @private
* @param {*} document - JSON document
* @param {Array<Object>} operations - undo operations
* @returns {*} document
*/
function applyUndo( document, operations ) {
	var operation;
	var i;

	for ( i = 0; i < operations.length; i++ ) {
		operation = operations[ i ];
		document = OPERATIONS[ operation.op ]( document, parsePointer( operation.path ), operation.value ).document;
	}
	return document;
}


// TESTS //

tape( 'move: the function moves a value (RFC 6902, A.6)', function test( t ) {
	var expected;
	var document;

	document = {
		'foo': {
			'bar': 'baz',
			'waldo': 'fred'
		},
		'qux': {
			'corge': 'grault'
		}
	};
	expected = {
		'document': {
			'foo': {
				'bar': 'baz'
			},
			'qux': {
				'corge': 'grault',
				'thud': 'fred'
			}
		},
		'undo': [
			{
				'op': 'remove',
				'path': '/qux/thud'
			},
			{
				'op': 'add',
				'path': '/foo/waldo',
				'value': 'fred'
			}
		]
	};
	t.deepEqual( move( document, [ 'foo', 'waldo' ], [ 'qux', 'thud' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'move: the function moves an array item (RFC 6902, A.7)', function test( t ) {
	var document;
	var expected;

	document = {
		'foo': [ 'all', 'grass', 'cows', 'eat' ]
	};
	expected = {
		'foo': [ 'all', 'cows', 'eat', 'grass' ]
	};
	t.deepEqual( move( document, [ 'foo', '1' ], [ 'foo', '3' ] ).document, expected, 'to a later position' );
	t.deepEqual( move( document, [ 'foo', '1' ], [ 'foo', '-' ] ).document, expected, 'to the end' );

	expected = {
		'foo': [ 'eat', 'all', 'grass', 'cows' ]
	};
	t.deepEqual( move( document, [ 'foo', '3' ], [ 'foo', '0' ] ).document, expected, 'to an earlier position' );
	t.end();
});

tape( 'move: the function replaces an existing property', function test( t ) {
	var document;
	var expected;

	document = {
		'a': 1,
		'b': 2
	};
	expected = {
		'document': {
			'b': 1
		},
		'undo': [
			{
				'op': 'replace',
				'path': '/b',
				'value': 2
			},
			{
				'op': 'add',
				'path': '/a',
				'value': 1
			}
		]
	};
	t.deepEqual( move( document, [ 'a' ], [ 'b' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'move: moving a value to its own place changes nothing', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'a': 1,
		'tags': [ 'draft', 'sales' ]
	};

	result = move( document, [ 'a' ], [ 'a' ] );
	t.strictEqual( result.document, document, 'returns the same document for a property' );
	t.deepEqual( result.undo, [], 'returns nothing to undo' );

	result = move( document, [ 'tags', '0' ], [ 'tags', '0' ] );
	t.strictEqual( result.document, document, 'returns the same document for an array item' );

	result = move( document, [], [] );
	t.strictEqual( result.document, document, 'returns the same document for the whole document' );

	expected = new PatchError( 'NOT_FOUND', '/b', 'path does not exist' );
	t.throws( move.bind( null, document, [ 'b' ], [ 'b' ] ), expected, 'throws if the value does not exist' );
	t.end();
});

tape( 'move: applying the undo operations in order restores the document', function test( t ) {
	var document;
	var result;
	var values;
	var i;

	document = {
		'title': 'Chart',
		'tags': [ 'draft', 'sales', 'new' ],
		'owner': {
			'name': 'Asha',
			'phones': [ [ 1, 2 ] ]
		}
	};
	values = [
		[ '/title', '/name' ],
		[ '/title', '/tags' ],
		[ '/title', '/tags/1' ],
		[ '/tags/0', '/tags/2' ],
		[ '/tags/2', '/tags/0' ],
		[ '/tags/0', '/tags/-' ],
		[ '/tags/1', '/title' ],
		[ '/tags', '/owner/phones/0/1' ],

		// Onto its own parent:
		[ '/owner/name', '/owner' ],

		// Onto the whole document:
		[ '/owner/phones/0', '' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = move( document, parsePointer( values[ i ][ 0 ] ), parsePointer( values[ i ][ 1 ] ) );
		t.notDeepEqual( result.document, document, 'moves ' + values[ i ].join( ' to ' ) );
		t.deepEqual( applyUndo( result.document, result.undo ), document, 'restores the document' );
	}
	t.end();
});

tape( 'move: the function throws an error with the path of `from` if there is no value to move', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/a', 'path does not exist' );
	t.throws( move.bind( null, document, [ 'a' ], [ 'b' ] ), expected, 'missing property' );
	t.throws( move.bind( null, document, [ 'a' ], [ 'b', 'c' ] ), expected, 'reports `from` if both are missing' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( move.bind( null, document, [ 'tags', '-' ], [ 'b' ] ), expected, 'end of an array' );
	t.end();
});

tape( 'move: the function throws an error with the path of `to` if the value cannot be added', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft', 'sales' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/a/b', 'parent does not exist' );
	t.throws( move.bind( null, document, [ 'tags' ], [ 'a', 'b' ] ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/tags/2', 'array position is out of range' );
	t.throws( move.bind( null, document, [ 'tags', '0' ], [ 'tags', '2' ] ), expected, 'counts positions after the item was removed' );
	t.end();
});

tape( 'move: the function does not change the document or the tokens', function test( t ) {
	var document;
	var expected;
	var result;
	var from;
	var to;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft', 'sales' ] ),
		'owner': Object.freeze( {} )
	});
	from = Object.freeze( [ 'tags', '0' ] );
	to = Object.freeze( [ 'title' ] );
	result = move( document, from, to );

	expected = {
		'tags': [ 'sales' ],
		'owner': {},
		'title': 'draft'
	};
	t.deepEqual( result.document, expected, 'accepts frozen values' );
	t.deepEqual( document.tags, [ 'draft', 'sales' ], 'does not change the document' );
	t.strictEqual( result.document.owner, document.owner, 'shares the unchanged part' );
	t.end();
});
