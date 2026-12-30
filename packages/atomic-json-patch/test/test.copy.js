'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var remove = require( './../lib/remove.js' );
var copy = require( './../lib/copy.js' );
var add = require( './../lib/add.js' );


// TESTS //

tape( 'copy: the function copies a value to a new property (RFC 6902, section 4.5)', function test( t ) {
	var expected;
	var document;

	document = {
		'a': {
			'b': 1
		}
	};
	expected = {
		'document': {
			'a': {
				'b': 1
			},
			'c': 1
		},
		'undo': [
			{
				'op': 'remove',
				'path': '/c'
			}
		]
	};
	t.deepEqual( copy( document, [ 'a', 'b' ], [ 'c' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'copy: the function replaces an existing property', function test( t ) {
	var expected;
	var document;

	document = {
		'a': 1,
		'b': 2
	};
	expected = {
		'document': {
			'a': 1,
			'b': 1
		},
		'undo': [
			{
				'op': 'replace',
				'path': '/b',
				'value': 2
			}
		]
	};
	t.deepEqual( copy( document, [ 'a' ], [ 'b' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'copy: the function inserts an array item', function test( t ) {
	t.deepEqual( copy( [ 'a', 'b' ], [ '1' ], [ '0' ] ).document, [ 'b', 'a', 'b' ], 'at the start' );
	t.deepEqual( copy( [ 'a', 'b' ], [ '0' ], [ '1' ] ).document, [ 'a', 'a', 'b' ], 'in the middle' );
	t.deepEqual( copy( [ 'a', 'b' ], [ '0' ], [ '-' ] ).document, [ 'a', 'b', 'a' ], 'at the end' );
	t.deepEqual( copy( [ 'a', 'b' ], [ '0' ], [ '0' ] ).document, [ 'a', 'a', 'b' ], 'at its own position' );
	t.end();
});

tape( 'copy: the function can copy the whole document into itself', function test( t ) {
	var document;
	var expected;

	document = {
		'a': 1
	};
	expected = {
		'a': 1,
		'b': {
			'a': 1
		}
	};
	t.deepEqual( copy( document, [], [ 'b' ] ).document, expected, 'does not create a cycle' );
	t.end();
});

tape( 'copy: the function can replace the whole document with a part of it', function test( t ) {
	var document;
	var result;

	document = {
		'a': [ 1 ]
	};
	result = copy( document, [ 'a' ], [] );
	t.deepEqual( result.document, [ 1 ], 'returns expected document' );
	t.strictEqual( result.undo[ 0 ].value, document, 'keeps the old document for undo' );
	t.end();
});

tape( 'copy: changing one of the two places later does not change the other', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'a': {
			'tags': [ 'draft' ]
		}
	};
	document = copy( document, [ 'a' ], [ 'b' ] ).document;
	t.strictEqual( document.a, document.b, 'shares the value' );

	expected = {
		'a': {
			'tags': [ 'draft' ]
		},
		'b': {
			'tags': [ 'draft', 'sales' ]
		}
	};
	result = add( document, [ 'b', 'tags', '-' ], 'sales' );
	t.deepEqual( result.document, expected, 'changes only the copy' );

	expected = {
		'a': {
			'tags': []
		},
		'b': {
			'tags': [ 'draft' ]
		}
	};
	result = remove( document, [ 'a', 'tags', '0' ] );
	t.deepEqual( result.document, expected, 'changes only the source' );
	t.end();
});

tape( 'copy: the function throws an error with the path of `from` if there is no value to copy', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/a', 'path does not exist' );
	t.throws( copy.bind( null, document, [ 'a' ], [ 'b' ] ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( copy.bind( null, document, [ 'tags', '-' ], [ 'b' ] ), expected, 'end of an array' );

	expected = new PatchError( 'NOT_FOUND', '/a', 'path does not exist' );
	t.throws( copy.bind( null, document, [ 'a' ], [ 'b', 'c' ] ), expected, 'reports `from` if both are missing' );
	t.end();
});

tape( 'copy: the function throws an error with the path of `to` if the value cannot be added', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/a/b', 'parent does not exist' );
	t.throws( copy.bind( null, document, [ 'tags' ], [ 'a', 'b' ] ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/tags/2', 'array position is out of range' );
	t.throws( copy.bind( null, document, [ 'tags', '0' ], [ 'tags', '2' ] ), expected, 'position after the end' );
	t.end();
});

tape( 'copy: the function does not change the document or the tokens', function test( t ) {
	var document;
	var result;
	var from;
	var to;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft' ] )
	});
	from = Object.freeze( [ 'tags', '0' ] );
	to = Object.freeze( [ 'tags', '-' ] );
	result = copy( document, from, to );

	t.deepEqual( result.document.tags, [ 'draft', 'draft' ], 'accepts frozen values' );
	t.deepEqual( document.tags, [ 'draft' ], 'does not change the document' );
	t.end();
});
