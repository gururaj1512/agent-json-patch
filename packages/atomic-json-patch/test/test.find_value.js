'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var findValue = require( './../lib/find_value.js' );


// TESTS //

tape( 'findValue: the function returns the value at a path', function test( t ) {
	var document = {
		'title': 'Chart',
		'none': null,
		'': 0,
		'a/b': {
			'm~n': false
		},
		'tags': [
			'draft',
			[ 'sales' ]
		]
	};
	t.strictEqual( findValue( document, [ 'title' ] ), 'Chart', 'property' );
	t.strictEqual( findValue( document, [ 'none' ] ), null, 'null' );
	t.strictEqual( findValue( document, [ '' ] ), 0, 'empty key' );
	t.strictEqual( findValue( document, [ 'a/b', 'm~n' ] ), false, 'nested property' );
	t.strictEqual( findValue( document, [ 'tags', '0' ] ), 'draft', 'array item' );
	t.strictEqual( findValue( document, [ 'tags', '1', '0' ] ), 'sales', 'nested array item' );
	t.end();
});

tape( 'findValue: the function returns the value itself, not a copy', function test( t ) {
	var document = {
		'tags': [ 'draft' ]
	};
	t.strictEqual( findValue( document, [ 'tags' ] ), document.tags, 'returns the same array' );
	t.strictEqual( findValue( document, [] ), document, 'returns the whole document if there are no tokens' );
	t.strictEqual( findValue( 'Chart', [] ), 'Chart', 'accepts a document which is not an array or object' );
	t.end();
});

tape( 'findValue: the function throws an error if the path does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'title': 'Chart',
		'tags': [ 'draft' ]
	};

	expected = new PatchError( 'NOT_FOUND', '/author', 'path does not exist' );
	t.throws( findValue.bind( null, document, [ 'author' ] ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/toString', 'path does not exist' );
	t.throws( findValue.bind( null, document, [ 'toString' ] ), expected, 'inherited property' );

	expected = new PatchError( 'NOT_FOUND', '/author/name', 'parent does not exist' );
	t.throws( findValue.bind( null, document, [ 'author', 'name' ] ), expected, 'missing parent' );

	expected = new PatchError( 'NOT_FOUND', '/title/0', 'parent is not an array or object' );
	t.throws( findValue.bind( null, document, [ 'title', '0' ] ), expected, 'parent is a string' );

	expected = new PatchError( 'NOT_FOUND', '/tags/1', 'array position is out of range' );
	t.throws( findValue.bind( null, document, [ 'tags', '1' ] ), expected, 'position after the last item' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( findValue.bind( null, document, [ 'tags', '-' ] ), expected, 'end of the array' );

	expected = new PatchError( 'NOT_FOUND', '/tags/00', 'array position must be a whole number without leading zeros' );
	t.throws( findValue.bind( null, document, [ 'tags', '00' ] ), expected, 'leading zero' );
	t.end();
});
