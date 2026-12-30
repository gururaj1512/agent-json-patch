'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var remove = require( './../lib/remove.js' );
var add = require( './../lib/add.js' );


// TESTS //

tape( 'remove: the function removes a property (RFC 6902, A.3)', function test( t ) {
	var expected;
	var document;

	document = {
		'baz': 'qux',
		'foo': 'bar'
	};
	expected = {
		'document': {
			'foo': 'bar'
		},
		'undo': [
			{
				'op': 'add',
				'path': '/baz',
				'value': 'qux'
			}
		]
	};
	t.deepEqual( remove( document, [ 'baz' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'remove: the function removes an array item (RFC 6902, A.4)', function test( t ) {
	var expected;
	var values;
	var result;
	var i;

	values = [
		[ '0', [ 'b', 'c' ], 'a' ],
		[ '1', [ 'a', 'c' ], 'b' ],
		[ '2', [ 'a', 'b' ], 'c' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = remove( [ 'a', 'b', 'c' ], [ values[ i ][ 0 ] ] );
		expected = {
			'op': 'add',
			'path': '/' + values[ i ][ 0 ],
			'value': values[ i ][ 2 ]
		};
		t.deepEqual( result.document, values[ i ][ 1 ], 'removes the item at ' + values[ i ][ 0 ] );
		t.deepEqual( result.undo, [ expected ], 'adds the item again to undo it' );
	}
	t.end();
});

tape( 'remove: the function removes the only item or property', function test( t ) {
	var document = {
		'a': 1
	};
	t.deepEqual( remove( [ 1 ], [ '0' ] ).document, [], 'returns an empty array' );
	t.deepEqual( remove( document, [ 'a' ] ).document, {}, 'returns an empty object' );
	t.end();
});

tape( 'remove: the function removes a `null` value', function test( t ) {
	var document;
	var result;

	document = {
		'a': null
	};
	result = remove( document, [ 'a' ] );
	t.deepEqual( result.document, {}, 'returns expected document' );
	t.strictEqual( result.undo[ 0 ].value, null, 'keeps the value for undo' );
	t.end();
});

tape( 'remove: adding the value again restores the document', function test( t ) {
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
		[ 'title' ],
		[ 'tags' ],
		[ 'tags', '0' ],
		[ 'tags', '1' ],
		[ 'tags', '2' ],
		[ 'owner', 'name' ],
		[ 'owner', 'phones', '0', '1' ]
	];

	for ( i = 0; i < values.length; i++ ) {
		result = remove( document, values[ i ] );
		t.notDeepEqual( result.document, document, 'removes /' + values[ i ].join( '/' ) );

		result = add( result.document, values[ i ], result.undo[ 0 ].value );
		t.deepEqual( result.document, document, 'restores /' + values[ i ].join( '/' ) );
	}
	t.end();
});

tape( 'remove: the function escapes the path of the undo operation', function test( t ) {
	var document = {
		'a/b': {
			'm~n': [ 1 ]
		}
	};
	t.strictEqual( remove( document, [ 'a/b', 'm~n', '0' ] ).undo[ 0 ].path, '/a~1b/m~0n/0', 'array item' );
	t.strictEqual( remove( document, [ 'a/b', 'm~n' ] ).undo[ 0 ].path, '/a~1b/m~0n', 'property' );
	t.end();
});

tape( 'remove: the function throws an error if a property does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'title': 'Chart',
		'none': void 0
	};

	expected = new PatchError( 'NOT_FOUND', '/author', 'path does not exist' );
	t.throws( remove.bind( null, document, [ 'author' ] ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/none', 'path does not exist' );
	t.throws( remove.bind( null, document, [ 'none' ] ), expected, 'undefined property' );

	expected = new PatchError( 'NOT_FOUND', '/toString', 'path does not exist' );
	t.throws( remove.bind( null, document, [ 'toString' ] ), expected, 'inherited property' );

	expected = new PatchError( 'NOT_FOUND', '/author/name', 'parent does not exist' );
	t.throws( remove.bind( null, document, [ 'author', 'name' ] ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/title/0', 'parent is not an array or object' );
	t.throws( remove.bind( null, document, [ 'title', '0' ] ), expected, 'parent is a string' );
	t.end();
});

tape( 'remove: the function throws an error if an array position does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft', 'sales' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/tags/2', 'array position is out of range' );
	t.throws( remove.bind( null, document, [ 'tags', '2' ] ), expected, 'position after the last item' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( remove.bind( null, document, [ 'tags', '-' ] ), expected, 'end of the array' );

	expected = new PatchError( 'NOT_FOUND', '/tags/01', 'array position must be a whole number without leading zeros' );
	t.throws( remove.bind( null, document, [ 'tags', '01' ] ), expected, 'leading zero' );

	expected = new PatchError( 'NOT_FOUND', '/tags/length', 'array position must be a whole number without leading zeros' );
	t.throws( remove.bind( null, document, [ 'tags', 'length' ] ), expected, 'array property' );
	t.end();
});

tape( 'remove: the function does not change the document or the tokens', function test( t ) {
	var document;
	var result;
	var tokens;

	document = Object.freeze( {
		'tags': Object.freeze( [ 'draft', 'sales' ] ),
		'owner': Object.freeze( {} )
	});
	tokens = Object.freeze( [ 'tags', '0' ] );
	result = remove( document, tokens );

	t.deepEqual( result.document.tags, [ 'sales' ], 'accepts frozen values' );
	t.deepEqual( document.tags, [ 'draft', 'sales' ], 'does not change the document' );
	t.strictEqual( result.document.owner, document.owner, 'shares the unchanged part' );
	t.end();
});
