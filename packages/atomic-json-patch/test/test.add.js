'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var add = require( './../lib/add.js' );


// TESTS //

tape( 'add: the function adds a property (RFC 6902, A.1)', function test( t ) {
	var expected;
	var document;

	document = {
		'foo': 'bar'
	};
	expected = {
		'document': {
			'foo': 'bar',
			'baz': 'qux'
		},
		'undo': [
			{
				'op': 'remove',
				'path': '/baz'
			}
		]
	};
	t.deepEqual( add( document, [ 'baz' ], 'qux' ), expected, 'returns expected value' );
	t.end();
});

tape( 'add: the function replaces an existing property (RFC 6902, section 4.1)', function test( t ) {
	var expected;
	var document;

	document = {
		'foo': [ 'bar' ]
	};
	expected = {
		'document': {
			'foo': 'baz'
		},
		'undo': [
			{
				'op': 'replace',
				'path': '/foo',
				'value': [ 'bar' ]
			}
		]
	};
	t.deepEqual( add( document, [ 'foo' ], 'baz' ), expected, 'returns expected value' );
	t.end();
});

tape( 'add: the function keeps the position of a replaced property', function test( t ) {
	var document;
	var result;

	document = {
		'a': 1,
		'b': 2
	};
	result = add( document, [ 'a' ], 3 );
	t.deepEqual( Object.keys( result.document ), [ 'a', 'b' ], 'returns expected keys' );
	t.end();
});

tape( 'add: the function undoes a `null` property with `replace`, and an undefined one with `remove`', function test( t ) {
	var document;
	var expected;

	document = {
		'a': null,
		'b': void 0
	};

	expected = {
		'op': 'replace',
		'path': '/a',
		'value': null
	};
	t.deepEqual( add( document, [ 'a' ], 1 ).undo, [ expected ], 'null property' );

	expected = {
		'op': 'remove',
		'path': '/b'
	};
	t.deepEqual( add( document, [ 'b' ], 1 ).undo, [ expected ], 'undefined property' );
	t.end();
});

tape( 'add: the function inserts an array item (RFC 6902, A.2)', function test( t ) {
	var expected;
	var values;
	var result;
	var i;

	values = [
		[ '0', [ 'x', 'a', 'b' ], '/0' ],
		[ '1', [ 'a', 'x', 'b' ], '/1' ],
		[ '2', [ 'a', 'b', 'x' ], '/2' ],
		[ '-', [ 'a', 'b', 'x' ], '/2' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = add( [ 'a', 'b' ], [ values[ i ][ 0 ] ], 'x' );
		expected = {
			'op': 'remove',
			'path': values[ i ][ 2 ]
		};
		t.deepEqual( result.document, values[ i ][ 1 ], 'inserts at ' + values[ i ][ 0 ] );
		t.deepEqual( result.undo, [ expected ], 'removes ' + values[ i ][ 2 ] + ' to undo it' );
	}
	t.end();
});

tape( 'add: the function adds the first item to an empty array', function test( t ) {
	t.deepEqual( add( [], [ '-' ], 'x' ).document, [ 'x' ], 'accepts `-`' );
	t.deepEqual( add( [], [ '0' ], 'x' ).document, [ 'x' ], 'accepts `0`' );
	t.end();
});

tape( 'add: the function inserts an array as one item (RFC 6902, A.16)', function test( t ) {
	var document;
	var expected;

	document = {
		'foo': [ 'bar' ]
	};
	expected = {
		'foo': [
			'bar',
			[ 'abc', 'def' ]
		]
	};
	t.deepEqual( add( document, [ 'foo', '-' ], [ 'abc', 'def' ] ).document, expected, 'returns expected value' );
	t.end();
});

tape( 'add: the function treats `-` and `01` as ordinary property names in an object', function test( t ) {
	var expected = {
		'-': 1
	};
	t.deepEqual( add( {}, [ '-' ], 1 ).document, expected, 'accepts `-`' );

	expected = {
		'01': 1
	};
	t.deepEqual( add( {}, [ '01' ], 1 ).document, expected, 'accepts `01`' );
	t.end();
});

tape( 'add: the function replaces the whole document if there are no tokens', function test( t ) {
	var document;
	var expected;

	document = {
		'foo': 'bar'
	};
	expected = {
		'document': 5,
		'undo': [
			{
				'op': 'replace',
				'path': '',
				'value': document
			}
		]
	};
	t.deepEqual( add( document, [], 5 ), expected, 'returns expected value' );
	t.end();
});

tape( 'add: the function escapes the path of the undo operation', function test( t ) {
	var document = {
		'a/b': {
			'm~n': []
		}
	};
	t.strictEqual( add( document, [ 'a/b', 'm~n', '-' ], 1 ).undo[ 0 ].path, '/a~1b/m~0n/0', 'array item' );
	t.strictEqual( add( document, [ 'a/b', '~1' ], 1 ).undo[ 0 ].path, '/a~1b/~01', 'new property' );
	t.strictEqual( add( document, [ 'a/b', 'm~n' ], 1 ).undo[ 0 ].path, '/a~1b/m~0n', 'existing property' );
	t.end();
});

tape( 'add: the function throws an error if the parent does not exist (RFC 6902, A.12)', function test( t ) {
	var document;
	var expected;

	document = {
		'title': 'Chart'
	};

	expected = new PatchError( 'NOT_FOUND', '/a/b', 'parent does not exist' );
	t.throws( add.bind( null, document, [ 'a', 'b' ], 1 ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/title/0', 'parent is not an array or object' );
	t.throws( add.bind( null, document, [ 'title', '0' ], 1 ), expected, 'parent is a string' );
	t.end();
});

tape( 'add: the function throws an error if an array position does not exist', function test( t ) {
	var document;
	var expected;
	var tokens;
	var i;

	document = {
		'tags': [ 'draft', 'sales' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/tags/3', 'array position is out of range' );
	t.throws( add.bind( null, document, [ 'tags', '3' ], 1 ), expected, 'position after the end' );

	tokens = [
		'-1',
		'01',
		'02',
		'length',
		''
	];

	for ( i = 0; i < tokens.length; i++ ) {
		expected = new PatchError( 'NOT_FOUND', '/tags/' + tokens[ i ], 'array position must be a whole number without leading zeros' );
		t.throws( add.bind( null, document, [ 'tags', tokens[ i ] ], 1 ), expected, 'throws for ' + JSON.stringify( tokens[ i ] ) );
	}
	t.end();
});

tape( 'add: the function does not change the document or the tokens', function test( t ) {
	var document;
	var result;
	var tokens;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft' ] ),
		'owner': Object.freeze( {} )
	});
	tokens = Object.freeze( [ 'tags', '-' ] );
	result = add( document, tokens, 'sales' );

	t.deepEqual( result.document.tags, [ 'draft', 'sales' ], 'accepts frozen values' );
	t.deepEqual( document.tags, [ 'draft' ], 'does not change the document' );
	t.strictEqual( result.document.owner, document.owner, 'shares the unchanged part' );
	t.end();
});
