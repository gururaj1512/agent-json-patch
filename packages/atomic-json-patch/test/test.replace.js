'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var replace = require( './../lib/replace.js' );


// TESTS //

tape( 'replace: the function replaces a property (RFC 6902, A.5)', function test( t ) {
	var expected;
	var document;

	document = {
		'baz': 'qux',
		'foo': 'bar'
	};
	expected = {
		'document': {
			'baz': 'boo',
			'foo': 'bar'
		},
		'undo': [
			{
				'op': 'replace',
				'path': '/baz',
				'value': 'qux'
			}
		]
	};
	t.deepEqual( replace( document, [ 'baz' ], 'boo' ), expected, 'returns expected value' );
	t.end();
});

tape( 'replace: the function replaces an array item without moving the others', function test( t ) {
	var expected;
	var values;
	var result;
	var i;

	values = [
		[ '0', [ 'x', 'b', 'c' ], 'a' ],
		[ '1', [ 'a', 'x', 'c' ], 'b' ],
		[ '2', [ 'a', 'b', 'x' ], 'c' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = replace( [ 'a', 'b', 'c' ], [ values[ i ][ 0 ] ], 'x' );
		expected = {
			'op': 'replace',
			'path': '/' + values[ i ][ 0 ],
			'value': values[ i ][ 2 ]
		};
		t.deepEqual( result.document, values[ i ][ 1 ], 'replaces the item at ' + values[ i ][ 0 ] );
		t.deepEqual( result.undo, [ expected ], 'returns expected undo operation' );
	}
	t.end();
});

tape( 'replace: the function can change the type of a value', function test( t ) {
	var document;
	var expected;
	var result;

	document = {
		'a': null
	};
	expected = {
		'a': [ 1 ]
	};
	result = replace( document, [ 'a' ], [ 1 ] );
	t.deepEqual( result.document, expected, 'replaces null with an array' );
	t.strictEqual( result.undo[ 0 ].value, null, 'keeps null for undo' );

	expected = {
		'a': null
	};
	result = replace( result.document, [ 'a' ], null );
	t.deepEqual( result.document, expected, 'replaces an array with null' );
	t.end();
});

tape( 'replace: the function keeps the position of a property', function test( t ) {
	var document;
	var result;

	document = {
		'a': 1,
		'b': 2
	};
	result = replace( document, [ 'a' ], 3 );
	t.deepEqual( Object.keys( result.document ), [ 'a', 'b' ], 'returns expected keys' );
	t.end();
});

tape( 'replace: the function replaces the whole document if there are no tokens', function test( t ) {
	var document;
	var expected;

	document = {
		'foo': 'bar'
	};
	expected = {
		'document': [ 1 ],
		'undo': [
			{
				'op': 'replace',
				'path': '',
				'value': document
			}
		]
	};
	t.deepEqual( replace( document, [], [ 1 ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'replace: replacing the value again restores the document', function test( t ) {
	var document;
	var result;
	var values;
	var i;

	document = {
		'title': 'Chart',
		'tags': [ 'draft', 'sales' ],
		'owner': {
			'phones': [ [ 1, 2 ] ]
		}
	};
	values = [
		[],
		[ 'title' ],
		[ 'tags' ],
		[ 'tags', '0' ],
		[ 'owner', 'phones', '0', '1' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = replace( document, values[ i ], 'x' );
		t.notDeepEqual( result.document, document, 'replaces the value at ' + JSON.stringify( result.undo[ 0 ].path ) );

		result = replace( result.document, values[ i ], result.undo[ 0 ].value );
		t.deepEqual( result.document, document, 'restores the value at ' + JSON.stringify( result.undo[ 0 ].path ) );
	}
	t.end();
});

tape( 'replace: the function escapes the path of the undo operation', function test( t ) {
	var document = {
		'a/b': {
			'm~n': [ 1 ]
		}
	};
	t.strictEqual( replace( document, [ 'a/b', 'm~n', '0' ], 2 ).undo[ 0 ].path, '/a~1b/m~0n/0', 'array item' );
	t.strictEqual( replace( document, [ 'a/b', 'm~n' ], 2 ).undo[ 0 ].path, '/a~1b/m~0n', 'property' );
	t.end();
});

tape( 'replace: the function throws an error if a property does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'title': 'Chart',
		'none': void 0
	};

	expected = new PatchError( 'NOT_FOUND', '/author', 'path does not exist' );
	t.throws( replace.bind( null, document, [ 'author' ], 1 ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/none', 'path does not exist' );
	t.throws( replace.bind( null, document, [ 'none' ], 1 ), expected, 'undefined property' );

	expected = new PatchError( 'NOT_FOUND', '/toString', 'path does not exist' );
	t.throws( replace.bind( null, document, [ 'toString' ], 1 ), expected, 'inherited property' );

	expected = new PatchError( 'NOT_FOUND', '/author/name', 'parent does not exist' );
	t.throws( replace.bind( null, document, [ 'author', 'name' ], 1 ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/title/0', 'parent is not an array or object' );
	t.throws( replace.bind( null, document, [ 'title', '0' ], 1 ), expected, 'parent is a string' );
	t.end();
});

tape( 'replace: the function throws an error if an array position does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft', 'sales' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/tags/2', 'array position is out of range' );
	t.throws( replace.bind( null, document, [ 'tags', '2' ], 1 ), expected, 'position after the last item' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( replace.bind( null, document, [ 'tags', '-' ], 1 ), expected, 'end of the array' );

	expected = new PatchError( 'NOT_FOUND', '/tags/01', 'array position must be a whole number without leading zeros' );
	t.throws( replace.bind( null, document, [ 'tags', '01' ], 1 ), expected, 'leading zero' );

	expected = new PatchError( 'NOT_FOUND', '/tags/length', 'array position must be a whole number without leading zeros' );
	t.throws( replace.bind( null, document, [ 'tags', 'length' ], 0 ), expected, 'array property' );
	t.end();
});

tape( 'replace: the function does not change the document or the tokens', function test( t ) {
	var document;
	var result;
	var tokens;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft', 'sales' ] ),
		'owner': Object.freeze( {} )
	});
	tokens = Object.freeze( [ 'tags', '0' ] );
	result = replace( document, tokens, 'new' );

	t.deepEqual( result.document.tags, [ 'new', 'sales' ], 'accepts frozen values' );
	t.deepEqual( document.tags, [ 'draft', 'sales' ], 'does not change the document' );
	t.strictEqual( result.document.owner, document.owner, 'shares the unchanged part' );
	t.end();
});
