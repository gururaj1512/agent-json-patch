'use strict';

// MODULES //

var tape = require( 'tape' );
var PatchError = require( './../lib/patch_error.js' );
var getValue = require( './../lib/get_value.js' );


// TESTS //

tape( 'getValue: the function returns the value at a pointer', function test( t ) {
	var document = {
		'title': 'Chart',
		'none': null,
		'a/b': {
			'm~n': false
		},
		'tags': [ 'draft', 'sales' ]
	};
	t.strictEqual( getValue( document, '/title' ), 'Chart', 'property' );
	t.strictEqual( getValue( document, '/none' ), null, 'null' );
	t.strictEqual( getValue( document, '/a~1b/m~0n' ), false, 'escaped keys' );
	t.strictEqual( getValue( document, '/tags/1' ), 'sales', 'array item' );
	t.strictEqual( getValue( document, '/tags' ), document.tags, 'returns the value itself, not a copy' );
	t.strictEqual( getValue( document, '' ), document, 'returns the whole document for an empty pointer' );
	t.strictEqual( getValue( 'Chart', '' ), 'Chart', 'accepts a document which is not an array or object' );
	t.end();
});

tape( 'getValue: the function throws an error if the path does not exist', function test( t ) {
	var document;
	var expected;

	document = {
		'tags': [ 'draft' ],
		'none': void 0
	};

	expected = new PatchError( 'NOT_FOUND', '/author', 'path does not exist' );
	t.throws( getValue.bind( null, document, '/author' ), expected, 'missing property' );

	expected = new PatchError( 'NOT_FOUND', '/none', 'path does not exist' );
	t.throws( getValue.bind( null, document, '/none' ), expected, 'undefined property' );

	expected = new PatchError( 'NOT_FOUND', '/toString', 'path does not exist' );
	t.throws( getValue.bind( null, document, '/toString' ), expected, 'inherited property' );

	expected = new PatchError( 'NOT_FOUND', '/tags/-', 'array position is out of range' );
	t.throws( getValue.bind( null, document, '/tags/-' ), expected, 'position after the last item' );
	t.end();
});

tape( 'getValue: the function throws an error if the pointer is not valid', function test( t ) {
	var expected;

	expected = new PatchError( 'INVALID_POINTER', 'tags', 'pointer must be empty or start with `/`' );
	t.throws( getValue.bind( null, {}, 'tags' ), expected, 'missing `/`' );

	expected = new PatchError( 'INVALID_POINTER', null, 'pointer must be a string' );
	t.throws( getValue.bind( null, {}, [ 'tags' ] ), expected, 'array of tokens' );
	t.throws( getValue.bind( null, {} ), expected, 'missing argument' );
	t.end();
});

tape( 'getValue: the function throws an error if the pointer contains a forbidden key', function test( t ) {
	var document;
	var expected;
	var message;
	var values;
	var i;

	// These keys exist in the document, as they are ordinary data in JSON:
	document = JSON.parse( '{"__proto__":{"a":1},"constructor":"Ferrari","b":{"prototype":2}}' );
	message = 'path must not contain `__proto__`, `constructor` or `prototype`';
	values = [
		'/__proto__',
		'/__proto__/a',
		'/constructor',
		'/b/prototype'
	];

	for ( i = 0; i < values.length; i++ ) {
		expected = new PatchError( 'INVALID_POINTER', values[ i ], message );
		t.throws( getValue.bind( null, document, values[ i ] ), expected, 'throws for ' + values[ i ] );
	}
	t.end();
});

tape( 'getValue: the function throws an error if the document is not JSON', function test( t ) {
	var expected = new PatchError( 'INVALID_DOCUMENT', null, 'document must be a JSON value' );
	t.throws( getValue.bind( null, void 0, '' ), expected, 'undefined' );
	t.throws( getValue.bind( null, new Date(), '/a' ), expected, 'class instance' );
	t.end();
});
